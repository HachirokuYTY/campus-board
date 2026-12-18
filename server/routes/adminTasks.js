// 任务管理：列表 / 详情 / 审核队列 / 通过 / 驳回 / 下架 / 强制完结
const router = require('express').Router();
const { pool, query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { offlineTask } = require('../utils/offline-task');
const { logOperation } = require('../utils/oplog');
const { changeBalance, TYPES } = require('../utils/balance');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

// 机审敏感词库（第二批会挪到规则配置，先内置）
const SENSITIVE_WORDS = ['代考', '代写', '论文代写', '刷课', '代上课', '替考', '违禁品', '烟草', '翻墙', '贷款', '套现'];

function scanSensitive(text) {
  const content = String(text || '');
  return SENSITIVE_WORDS.filter(w => content.includes(w));
}

function buildWhere(q) {
  const where = ['1=1'];
  const params = [];
  if (q.keyword) {
    where.push('(t.title LIKE ? OR t.description LIKE ? OR t.id = ?)');
    const kw = `%${q.keyword}%`;
    params.push(kw, kw, Number(q.keyword) || 0);
  }
  if (q.category) {
    where.push('t.tags LIKE ?');
    params.push(`%${q.category}%`);
  }
  if (q.status === 'dispute') {
    where.push('EXISTS (SELECT 1 FROM disputes d WHERE d.task_id = t.id AND d.status < 2)');
  } else if (q.status !== undefined && q.status !== '') {
    where.push('t.status = ?');
    params.push(Number(q.status));
  }
  if (q.reviewStatus !== undefined && q.reviewStatus !== '') {
    where.push('t.review_status = ?');
    params.push(Number(q.reviewStatus));
  }
  if (q.amountMin) {
    where.push('t.budget >= ?');
    params.push(Number(q.amountMin));
  }
  if (q.amountMax) {
    where.push('t.budget <= ?');
    params.push(Number(q.amountMax));
  }
  if (q.startDate) {
    where.push('t.created_at >= ?');
    params.push(q.startDate + ' 00:00:00');
  }
  if (q.endDate) {
    where.push('t.created_at <= ?');
    params.push(q.endDate + ' 23:59:59');
  }
  return { sql: where.join(' AND '), params };
}

// 审核队列（放在 /:id 之前）
router.get('/tasks/review/queue', requirePerm('task:review'), asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT t.id, t.title, t.budget, t.tags, t.description, t.images, t.created_at,
            TIMESTAMPDIFF(MINUTE, t.created_at, NOW()) AS wait_minutes,
            u.nickname AS publisher_name, u.avatar AS publisher_avatar, u.credit_score AS publisher_credit
     FROM tasks t LEFT JOIN users u ON t.publisher_id = u.id
     WHERE t.review_status = 0 AND t.status <> 5
     ORDER BY t.created_at ASC LIMIT 100`
  );
  const list = rows.map(r => ({
    ...r,
    hits: scanSensitive(r.title + ' ' + r.description),
    overdue: Number(r.wait_minutes) > 60,
  }));
  res.json({ code: 0, data: { total: list.length, list } });
}));

// 任务列表
router.get('/tasks', asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(100, Math.max(1, Number(req.query.size) || 20));
  const { sql, params } = buildWhere(req.query);

  const countRows = await query(`SELECT COUNT(*) AS total FROM tasks t WHERE ${sql}`, params);
  const rows = await query(
    `SELECT t.id, t.title, t.description, t.budget, t.tags, t.status, t.review_status, t.is_urgent,
            t.created_at, t.finished_at, t.publisher_id, t.receiver_id,
            pu.nickname AS publisher_name, pu.avatar AS publisher_avatar,
            ru.nickname AS receiver_name, ru.avatar AS receiver_avatar,
            (SELECT COUNT(*) FROM disputes d WHERE d.task_id = t.id AND d.status < 2) AS dispute_flag
     FROM tasks t
     LEFT JOIN users pu ON t.publisher_id = pu.id
     LEFT JOIN users ru ON t.receiver_id = ru.id
     WHERE ${sql}
     ORDER BY t.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, size, (page - 1) * size]
  );

  res.json({ code: 0, data: { total: Number(countRows[0].total), page, size, list: rows } });
}));

// 任务详情
router.get('/tasks/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const rows = await query(
    `SELECT t.*,
            pu.nickname AS publisher_name, pu.avatar AS publisher_avatar, pu.student_no AS publisher_no,
            pu.credit_score AS publisher_credit, pu.campus AS publisher_campus, pu.school AS publisher_school,
            ru.nickname AS receiver_name, ru.avatar AS receiver_avatar, ru.student_no AS receiver_no,
            ru.credit_score AS receiver_credit, ru.campus AS receiver_campus,
            a.name AS reviewer_name
     FROM tasks t
     LEFT JOIN users pu ON t.publisher_id = pu.id
     LEFT JOIN users ru ON t.receiver_id = ru.id
     LEFT JOIN admins a ON t.reviewer_id = a.id
     WHERE t.id = ?`,
    [id]
  );
  const task = rows[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });

  const [orderRows, chatRows, disputeRows, violationRows] = await Promise.all([
    query('SELECT * FROM orders WHERE task_id = ? ORDER BY id DESC LIMIT 1', [id]),
    query('SELECT id, from_user, to_user, content, created_at FROM chat WHERE task_id = ? ORDER BY created_at', [id]),
    query('SELECT id, status, focus, created_at FROM disputes WHERE task_id = ? ORDER BY id DESC', [id]),
    query(
      `SELECT COUNT(*) AS cnt FROM operation_logs
       WHERE target_type = 'user' AND target_id = ? AND action IN ('封禁账号','警告','信用分调整')`,
      [String(task.publisher_id)]
    ),
  ]);

  res.json({
    code: 0,
    data: {
      task,
      order: orderRows[0] || null,
      chat: chatRows,
      disputes: disputeRows,
      publisherViolations: Number(violationRows[0].cnt),
      sensitiveHits: scanSensitive(task.title + ' ' + task.description),
    },
  });
}));

// 审核通过
router.post('/tasks/:id/approve', requirePerm('task:review'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const rows = await query('SELECT * FROM tasks WHERE id = ?', [id]);
  const task = rows[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  if (Number(task.review_status) !== 0) return res.status(400).json({ code: 400, message: '该任务已审核' });

  const updated = await query(
    'UPDATE tasks SET review_status = 1, reviewer_id = ?, reviewed_at = NOW(), review_reason = ? WHERE id = ? AND review_status = 0 AND status = 0',
    [req.admin.id, '', id]
  );
  if (!updated.affectedRows) return res.status(409).json({ code: 409, message: '任务状态已变化' });
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [task.publisher_id, '任务审核通过', `你的委托《${task.title}》已通过审核，现已展示在任务广场。`, 'task_approve']
  );
  await logOperation({
    req, module: '任务审核', action: '审核通过', targetType: 'task', targetId: id,
    before: { review_status: 0 }, after: { review_status: 1 }, reason: '内容合规',
  });

  res.json({ code: 0, message: '已通过' });
}));

// 审核驳回（驳回即下架并退款）
router.post('/tasks/:id/reject', requirePerm('task:review'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const reason = String((req.body && req.body.reason) || '').trim();
  if (!reason) return res.status(400).json({ code: 400, message: '驳回必须填写原因' });

  const rows = await query('SELECT * FROM tasks WHERE id = ?', [id]);
  const task = rows[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[locked]] = await conn.query('SELECT * FROM tasks WHERE id = ? FOR UPDATE', [id]);
    if (!locked || locked.status !== 0 || locked.review_status !== 0) {
      await conn.rollback();
      return res.status(409).json({ code: 409, message: '任务状态已变化' });
    }
    const [orders] = await conn.query('SELECT * FROM orders WHERE task_id = ? AND status = 0 FOR UPDATE', [id]);
    if (orders.length !== 1) {
      await conn.rollback();
      return res.status(409).json({ code: 409, message: '任务积分订单状态异常' });
    }
    for (const o of orders) {
      if (Number(o.status) === 0) {
        await conn.query('UPDATE orders SET status = 2, settled_at = NOW() WHERE id = ?', [o.id]);
        await changeBalance(conn, o.publisher_id, o.amount, TYPES.REFUND, {
          refType: 'task',
          refId: id,
          remark: '任务审核未通过退款',
        });
      }
    }
    await conn.query(
      'UPDATE tasks SET review_status = 2, status = 5, review_reason = ?, reviewer_id = ?, reviewed_at = NOW() WHERE id = ?',
      [reason, req.admin.id, id]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [task.publisher_id, '任务审核未通过', `《${task.title}》未通过审核，原因：${reason}\n${task.budget} 积分已退回账户。`, 'task_reject']
  );
  await logOperation({
    req, module: '任务审核', action: '驳回任务', targetType: 'task', targetId: id,
    before: { review_status: task.review_status, status: task.status },
    after: { review_status: 2, status: 5 }, amount: Number(task.budget), reason,
  });

  res.json({ code: 0, message: '已驳回并退款' });
}));

// 批量下架（放在 /:id 之前）
router.post('/tasks/batch/offline', requirePerm('task:offline'), asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  const reason = String((req.body && req.body.reason) || '').trim();
  if (!ids.length) return res.status(400).json({ code: 400, message: '请选择要下架的任务' });
  if (!reason) return res.status(400).json({ code: 400, message: '批量下架必须填写原因' });

  let count = 0;
  for (const id of ids) {
    const rows = await query('SELECT * FROM tasks WHERE id = ?', [id]);
    const task = rows[0];
    if (!task || !await offlineTask(id, reason)) continue;
    await query(
      'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
      [task.publisher_id, '任务已被下架', `《${task.title}》因「${reason}」被平台下架，如有异议可联系客服。`, 'task_offline']
    );
    count++;
  }
  await logOperation({
    req, module: '任务管理', action: '批量下架', targetType: 'task', targetId: ids.join(','),
    after: { ids }, reason,
  });

  res.json({ code: 0, data: { count }, message: `已下架 ${count} 个任务` });
}));

// 单个下架
router.post('/tasks/:id/offline', requirePerm('task:offline'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const reason = String((req.body && req.body.reason) || '').trim();
  if (!reason) return res.status(400).json({ code: 400, message: '下架必须填写原因' });

  const rows = await query('SELECT * FROM tasks WHERE id = ?', [id]);
  const task = rows[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });

  if (!await offlineTask(id, reason)) return res.status(409).json({ code: 409, message: '任务状态不可下架' });
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [task.publisher_id, '任务已被下架', `《${task.title}》因「${reason}」被平台下架。`, 'task_offline']
  );
  await logOperation({
    req, module: '任务管理', action: '下架任务', targetType: 'task', targetId: id,
    before: { status: task.status }, after: { status: 5 }, reason,
  });

  res.json({ code: 0, message: '已下架' });
}));

// 强制完结（结算给接单人）
router.post('/tasks/:id/force-finish', requirePerm('task:finish'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const reason = String((req.body && req.body.reason) || '').trim();
  if (!reason) return res.status(400).json({ code: 400, message: '强制完结必须填写原因' });

  const rows = await query('SELECT * FROM tasks WHERE id = ?', [id]);
  const task = rows[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  if (!task.receiver_id) return res.status(400).json({ code: 400, message: '该任务还没有接单人，无法完结' });
  if (Number(task.status) === 4) return res.status(400).json({ code: 400, message: '任务已完成' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[locked]] = await conn.query('SELECT * FROM tasks WHERE id = ? FOR UPDATE', [id]);
    if (!locked || ![1, 2, 3].includes(locked.status) || !locked.receiver_id || locked.receiver_id !== task.receiver_id) {
      await conn.rollback();
      return res.status(409).json({ code: 409, message: '任务状态已变化' });
    }
    const [orders] = await conn.query('SELECT * FROM orders WHERE task_id = ? AND status = 0 FOR UPDATE', [id]);
    if (orders.length !== 1) {
      await conn.rollback();
      return res.status(409).json({ code: 409, message: '任务积分订单状态异常' });
    }
    for (const o of orders) {
      if (Number(o.status) === 0) {
        await conn.query('UPDATE orders SET status = 1, settled_at = NOW(), receiver_id = ? WHERE id = ?', [task.receiver_id, o.id]);
        await changeBalance(conn, task.receiver_id, o.amount, TYPES.SETTLE, {
          refType: 'task',
          refId: id,
          remark: '管理员强制完结结算',
        });
      }
    }
    await conn.query('UPDATE tasks SET status = 4, finished_at = NOW() WHERE id = ?', [id]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [task.receiver_id, '委托已由平台强制完结', `《${task.title}》已由管理员强制完结，${task.budget} 积分已发放至你的账户。`, 'task_finish']
  );
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [task.publisher_id, '委托已被平台强制完结', `《${task.title}》已由管理员强制完结，原因：${reason}。`, 'task_finish']
  );
  await logOperation({
    req, module: '任务管理', action: '强制完结', targetType: 'task', targetId: id,
    before: { status: task.status }, after: { status: 4 }, amount: Number(task.budget), reason,
  });

  res.json({ code: 0, message: '已强制完结并结算' });
}));

// 转人工复审：留在待审队列，标记复审来源
router.post('/tasks/:id/manual-review', requirePerm('task:review'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const reason = String((req.body && req.body.reason) || '机审存疑，转人工复审').trim();

  const rows = await query('SELECT * FROM tasks WHERE id = ?', [id]);
  const task = rows[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  if (Number(task.review_status) !== 0) return res.status(400).json({ code: 400, message: '该任务已审核' });

  await query('UPDATE tasks SET review_reason = ? WHERE id = ?', [reason, id]);
  await logOperation({
    req, module: '任务审核', action: '转人工复审', targetType: 'task', targetId: id,
    after: { review_status: 0 }, reason,
  });

  res.json({ code: 0, message: '已标记为人工复审' });
}));

module.exports = router;
