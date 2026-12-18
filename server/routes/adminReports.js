const { offlineTask } = require('../utils/offline-task');
// 举报工单：列表 / 详情 / 受理 / 办结（含处罚联动）/ 驳回
const router = require('express').Router();
const { pool, query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { logOperation } = require('../utils/oplog');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

const TYPE_TEXT = { content: '违规内容', fraud: '欺诈交易', harass: '骚扰辱骂', safety: '安全隐患' };
const STATUS_TEXT = { 0: '待受理', 1: '处理中', 2: '已办结', 3: '已驳回' };

// 目标对象归属人
async function resolveTargetOwner(targetType, targetId) {
  if (targetType === 'task') {
    const rows = await query('SELECT id, publisher_id owner_id, title FROM tasks WHERE id = ?', [targetId]);
    return rows[0] || null;
  }
  if (targetType === 'item') {
    const rows = await query('SELECT id, user_id owner_id, title FROM items WHERE id = ?', [targetId]);
    return rows[0] || null;
  }
  if (targetType === 'user') {
    const rows = await query('SELECT id, id owner_id, nickname title FROM users WHERE id = ?', [targetId]);
    return rows[0] || null;
  }
  return null;
}

// 列表
router.get('/reports', requirePerm('report:view'), asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(100, Math.max(1, Number(req.query.size) || 20));
  const { status = '', type = '', keyword = '', startDate = '', endDate = '' } = req.query;

  const where = ['1=1'];
  const args = [];
  if (status !== '') { where.push('r.status = ?'); args.push(Number(status)); }
  if (type) { where.push('r.type = ?'); args.push(type); }
  if (keyword.trim()) {
    where.push('(r.content_snapshot LIKE ? OR r.id = ?)');
    args.push(`%${keyword.trim()}%`, Number(keyword) || 0);
  }
  if (startDate) { where.push('r.created_at >= ?'); args.push(`${startDate} 00:00:00`); }
  if (endDate) { where.push('r.created_at <= ?'); args.push(`${endDate} 23:59:59`); }
  const whereSql = where.join(' AND ');

  const counts = await query(`SELECT COUNT(*) total FROM reports r WHERE ${whereSql}`, args);
  const list = await query(
    `SELECT r.id, r.target_type, r.target_id, r.type, r.status, r.content_snapshot, r.created_at,
            r.result, r.penalty, u.nickname reporter_name, u.avatar reporter_avatar
     FROM reports r LEFT JOIN users u ON r.reporter_id = u.id
     WHERE ${whereSql}
     ORDER BY FIELD(r.status, 0, 1, 2, 3), r.created_at DESC
     LIMIT ? OFFSET ?`,
    [...args, size, (page - 1) * size]
  );

  const enriched = [];
  for (const row of list) {
    const target = await resolveTargetOwner(row.target_type, row.target_id);
    enriched.push({
      ...row,
      type_text: TYPE_TEXT[row.type] || row.type,
      status_text: STATUS_TEXT[row.status] || '未知',
      target_title: target?.title || `#${row.target_id}`,
      target_owner: target?.owner_id || null,
    });
  }

  res.json({ code: 0, data: { total: counts[0].total, page, size, list: enriched } });
}));

// 详情
router.get('/reports/:id', requirePerm('report:view'), asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT r.*, u.nickname reporter_name, u.avatar reporter_avatar, u.student_no reporter_no
     FROM reports r LEFT JOIN users u ON r.reporter_id = u.id WHERE r.id = ?`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ code: 404, message: '工单不存在' });

  const report = rows[0];
  const target = await resolveTargetOwner(report.target_type, report.target_id);
  let owner = null;
  let ownerReports = 0;
  if (target?.owner_id) {
    const owners = await query(
      'SELECT id, nickname, avatar, student_no, credit_score, balance, campus, ban_until FROM users WHERE id = ?',
      [target.owner_id]
    );
    owner = owners[0] || null;
    const cnt = await query(
      `SELECT COUNT(*) c FROM reports WHERE target_type = ? AND target_id IN
       (SELECT id FROM ${report.target_type === 'item' ? 'items WHERE user_id = ?' : 'tasks WHERE publisher_id = ?'})`,
      [report.target_type, target.owner_id]
    );
    ownerReports = cnt[0].c;
  }

  const history = await query(
    `SELECT id, type, status, LEFT(content_snapshot, 60) snapshot, created_at
     FROM reports WHERE target_type = ? AND target_id = ? ORDER BY created_at DESC LIMIT 6`,
    [report.target_type, report.target_id]
  );

  res.json({
    code: 0,
    data: {
      report: { ...report, type_text: TYPE_TEXT[report.type] || report.type, status_text: STATUS_TEXT[report.status] || '未知' },
      target: target ? { id: target.id, title: target.title, owner_id: target.owner_id } : null,
      owner,
      ownerReports,
      history,
    },
  });
}));

// 受理
router.post('/reports/:id/take', requirePerm('report:handle'), asyncHandler(async (req, res) => {
  const rows = await query('SELECT id, status FROM reports WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '工单不存在' });
  if (Number(rows[0].status) !== 0) return res.status(400).json({ code: 400, message: '该工单已被处理' });

  await query('UPDATE reports SET status = 1, handler_id = ? WHERE id = ?', [req.admin.id, req.params.id]);
  await logOperation({ req, module: '举报工单', action: '受理工单', targetType: 'report', targetId: req.params.id, after: { status: 1 } });

  res.json({ code: 0, data: { id: Number(req.params.id) }, message: '已受理' });
}));

// 办结
router.post('/reports/:id/handle', requirePerm('report:handle'), asyncHandler(async (req, res) => {
  const body = req.body || {};
  const result = String(body.result || '').trim();
  const reason = String(body.reason || '').trim();
  const penalties = Array.isArray(body.penalties) ? body.penalties.filter((p) => ['warn', 'credit', 'ban'].includes(p)) : [];
  if (!result) return res.status(400).json({ code: 400, message: '请选择处理结论' });
  if (!reason) return res.status(400).json({ code: 400, message: '请填写处理说明' });

  const rows = await query('SELECT * FROM reports WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '工单不存在' });
  const report = rows[0];
  if (Number(report.status) === 2 || Number(report.status) === 3) {
    return res.status(400).json({ code: 400, message: '该工单已结束' });
  }

  const target = await resolveTargetOwner(report.target_type, report.target_id);
  const ownerId = target?.owner_id || null;
  const done = [];

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    if (ownerId && penalties.length) {
      if (penalties.includes('credit')) {
        await conn.query('UPDATE users SET credit_score = GREATEST(0, credit_score - 10) WHERE id = ?', [ownerId]);
        done.push('扣 10 信用分');
      }
      if (penalties.includes('ban')) {
        await conn.query('UPDATE users SET ban_until = DATE_ADD(NOW(), INTERVAL 7 DAY) WHERE id = ?', [ownerId]);
        done.push('封禁 7 天');
      }
    }

    // 内容类举报且结论为「违规成立」时联动下架目标
    if (body.offlineTarget && ownerId) {
      if (report.target_type === 'item') {
        await conn.query(
          'UPDATE items SET status = 2, offline_reason = ?, offline_by = ?, offline_at = NOW() WHERE id = ?',
          [`举报核实：${result}`, req.admin.id, report.target_id]
        );
        done.push('商品已下架');
      }
    }

    await conn.query(
      'UPDATE reports SET status = 2, result = ?, penalty = ?, handler_id = ?, handled_at = NOW() WHERE id = ?',
      [result, done.join('、'), req.admin.id, report.id]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  // 通知举报人
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [report.reporter_id, '举报处理结果', `你提交的举报（#${report.id}）已处理：${result}。感谢你共同维护校园环境。`, 'report']
  );
  // 通知被举报人
  if (ownerId) {
    const penaltyText = done.length ? `平台同时对账号采取：${done.join('、')}。` : '';
    await query(
      'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
      [ownerId, '举报处理通知', `你的内容被举报并核实，处理结论：${result}。${penaltyText}${reason}`, 'report']
    );
  }
  if (penalties.includes('warn') && ownerId) done.push('警告通知');

  await logOperation({
    req, module: '举报工单', action: '办结工单', targetType: 'report', targetId: report.id,
    before: { status: report.status }, after: { status: 2, result, penalties }, reason,
  });

  res.json({ code: 0, data: { id: report.id, result, actions: done }, message: '已办结' });
}));

// 驳回
router.post('/reports/:id/reject', requirePerm('report:handle'), asyncHandler(async (req, res) => {
  const reason = String(req.body?.reason || '').trim();
  if (!reason) return res.status(400).json({ code: 400, message: '请填写驳回原因' });

  const rows = await query('SELECT * FROM reports WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '工单不存在' });
  if (Number(rows[0].status) >= 2) return res.status(400).json({ code: 400, message: '该工单已结束' });

  await query(
    'UPDATE reports SET status = 3, result = ?, handler_id = ?, handled_at = NOW() WHERE id = ?',
    [reason, req.admin.id, req.params.id]
  );
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [rows[0].reporter_id, '举报未予受理', `你提交的举报（#${rows[0].id}）经核实未达到处理标准，原因：${reason}`, 'report']
  );
  await logOperation({
    req, module: '举报工单', action: '驳回工单', targetType: 'report', targetId: rows[0].id,
    before: { status: rows[0].status }, after: { status: 3 }, reason,
  });

  res.json({ code: 0, data: { id: rows[0].id }, message: '已驳回' });
}));

module.exports = router;
