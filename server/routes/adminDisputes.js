// 纠纷仲裁：列表 / 详情 / 判责（资金处理 + 处罚联动 + 双方通知）
const router = require('express').Router();
const { pool, query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { logOperation } = require('../utils/oplog');
const { changeBalance, TYPES } = require('../utils/balance');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

// 列表
router.get('/disputes', requirePerm('dispute:view'), asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(100, Math.max(1, Number(req.query.size) || 20));
  const where = ['1=1'];
  const params = [];
  if (req.query.status !== undefined && req.query.status !== '') {
    where.push('d.status = ?');
    params.push(Number(req.query.status));
  }
  if (req.query.focus) {
    where.push('d.focus = ?');
    params.push(req.query.focus);
  }
  if (req.query.keyword) {
    where.push('(t.title LIKE ? OR d.id = ?)');
    params.push(`%${req.query.keyword}%`, Number(req.query.keyword) || 0);
  }

  const sql = where.join(' AND ');
  const countRows = await query(
    `SELECT COUNT(*) AS total FROM disputes d LEFT JOIN tasks t ON d.task_id = t.id WHERE ${sql}`,
    params
  );
  const rows = await query(
    `SELECT d.id, d.task_id, d.focus, d.status, d.created_at, d.amount_settled, d.amount_refunded,
            t.title, t.budget, t.tags,
            pu.nickname AS publisher_name, pu.avatar AS publisher_avatar, pu.credit_score AS publisher_credit,
            ru.nickname AS receiver_name, ru.avatar AS receiver_avatar, ru.credit_score AS receiver_credit
     FROM disputes d
     LEFT JOIN tasks t ON d.task_id = t.id
     LEFT JOIN users pu ON d.publisher_id = pu.id
     LEFT JOIN users ru ON d.receiver_id = ru.id
     WHERE ${sql}
     ORDER BY FIELD(d.status, 0, 1, 2), d.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, size, (page - 1) * size]
  );

  res.json({ code: 0, data: { total: Number(countRows[0].total), page, size, list: rows } });
}));

// 详情
router.get('/disputes/:id', requirePerm('dispute:view'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const rows = await query(
    `SELECT d.*, t.title, t.description, t.budget, t.tags, t.images, t.status AS task_status,
            pu.nickname AS publisher_name, pu.avatar AS publisher_avatar, pu.student_no AS publisher_no,
            pu.credit_score AS publisher_credit,
            ru.nickname AS receiver_name, ru.avatar AS receiver_avatar, ru.student_no AS receiver_no,
            ru.credit_score AS receiver_credit
     FROM disputes d
     LEFT JOIN tasks t ON d.task_id = t.id
     LEFT JOIN users pu ON d.publisher_id = pu.id
     LEFT JOIN users ru ON d.receiver_id = ru.id
     WHERE d.id = ?`,
    [id]
  );
  const dispute = rows[0];
  if (!dispute) return res.status(404).json({ code: 404, message: '纠纷不存在' });

  const [orderRows, chatRows] = await Promise.all([
    query('SELECT * FROM orders WHERE task_id = ? ORDER BY id DESC LIMIT 1', [dispute.task_id]),
    query('SELECT id, from_user, to_user, content, created_at FROM chat WHERE task_id = ? ORDER BY created_at', [dispute.task_id]),
  ]);

  res.json({
    code: 0,
    data: {
      dispute,
      order: orderRows[0] || null,
      chat: chatRows,
      publisherProof: (dispute.publisher_proof || '').split(',').filter(Boolean),
      receiverProof: (dispute.receiver_proof || '').split(',').filter(Boolean),
    },
  });
}));

// 判责
router.post('/disputes/:id/verdict', requirePerm('dispute:verdict'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body || {};
  const liable = ['publisher', 'receiver', 'both', 'none'].includes(body.liable) ? body.liable : '';
  const fundMode = ['settle', 'refund', 'partial'].includes(body.fundMode) ? body.fundMode : '';
  const ratio = Math.min(1, Math.max(0, Number(body.ratio) || 0.5));
  const penalties = Array.isArray(body.penalties) ? body.penalties.filter(p => ['warn', 'credit', 'ban'].includes(p)) : [];
  const reason = String(body.reason || '').trim();

  if (!liable) return res.status(400).json({ code: 400, message: '请选择责任方' });
  if (!fundMode) return res.status(400).json({ code: 400, message: '请选择积分处理方式' });
  if (!reason) return res.status(400).json({ code: 400, message: '判责必须填写说明' });

  const rows = await query('SELECT * FROM disputes WHERE id = ?', [id]);
  const dispute = rows[0];
  if (!dispute) return res.status(404).json({ code: 404, message: '纠纷不存在' });
  if (Number(dispute.status) === 2) return res.status(400).json({ code: 400, message: '该纠纷已判责' });

  const tasks = await query('SELECT * FROM tasks WHERE id = ?', [dispute.task_id]);
  const task = tasks[0];
  if (!task) return res.status(404).json({ code: 404, message: '关联任务不存在' });

  const budget = Number(task.budget) || 0;
  let settleAmount = 0;
  let refundAmount = 0;
  if (fundMode === 'settle') {
    settleAmount = budget;
  } else if (fundMode === 'refund') {
    refundAmount = budget;
  } else {
    settleAmount = Number((budget * ratio).toFixed(2));
    refundAmount = Number((budget - settleAmount).toFixed(2));
  }

  // 处罚对象：按责任方决定
  const targets = [];
  if (liable === 'publisher' || liable === 'both') targets.push(dispute.publisher_id);
  if (liable === 'receiver' || liable === 'both') targets.push(dispute.receiver_id);
  const creditDelta = penalties.includes('credit') ? -10 : 0;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[current]] = await conn.query('SELECT status FROM disputes WHERE id = ? FOR UPDATE', [id]);
    const [[lockedTask]] = await conn.query('SELECT status, receiver_id FROM tasks WHERE id = ? FOR UPDATE', [dispute.task_id]);
    const [orders] = await conn.query('SELECT * FROM orders WHERE task_id = ? AND status = 0 FOR UPDATE', [dispute.task_id]);
    if (!current || current.status === 2 || !lockedTask || ![1, 2, 3].includes(lockedTask.status) ||
        orders.length !== 1 || lockedTask.receiver_id !== dispute.receiver_id || orders[0].amount !== budget) {
      await conn.rollback();
      return res.status(409).json({ code: 409, message: '任务或纠纷已处理，请刷新' });
    }
    for (const o of orders) {
      if (Number(o.status) === 0) {
        await conn.query(
          'UPDATE orders SET status = ?, settled_at = NOW(), receiver_id = ? WHERE id = ?',
          [settleAmount >= refundAmount ? 1 : 2, dispute.receiver_id, o.id]
        );
      }
    }
    if (settleAmount > 0) {
      await changeBalance(conn, dispute.receiver_id, settleAmount, TYPES.ARBITRATE, {
        refType: 'task',
        refId: dispute.task_id,
        remark: '纠纷仲裁结算给接单人',
      });
    }
    if (refundAmount > 0) {
      await changeBalance(conn, dispute.publisher_id, refundAmount, TYPES.ARBITRATE, {
        refType: 'task',
        refId: dispute.task_id,
        remark: '纠纷仲裁退款给发布者',
      });
    }
    for (const uid of targets) {
      if (creditDelta) {
        await conn.query('UPDATE users SET credit_score = GREATEST(0, credit_score + ?) WHERE id = ?', [creditDelta, uid]);
      }
      if (penalties.includes('ban')) {
        await conn.query('UPDATE users SET ban_until = DATE_ADD(NOW(), INTERVAL 7 DAY) WHERE id = ?', [uid]);
      }
    }
    await conn.query('UPDATE tasks SET status = 4, finished_at = COALESCE(finished_at, NOW()) WHERE id = ?', [dispute.task_id]);

    const verdict = { liable, fundMode, ratio: fundMode === 'partial' ? ratio : null, settleAmount, refundAmount, penalties, reason };
    await conn.query(
      `UPDATE disputes SET status = 2, verdict = ?, verdict_reason = ?, amount_settled = ?, amount_refunded = ?,
              handler_id = ?, handled_at = NOW() WHERE id = ?`,
      [JSON.stringify(verdict), reason, settleAmount, refundAmount, req.admin.id, id]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  const fundText = fundMode === 'settle'
    ? `委托积分 ${settleAmount} 积分全额结算给接单人`
    : fundMode === 'refund'
      ? `委托积分 ${refundAmount} 积分全额退还给你`
      : `委托积分按 ${Math.round(ratio * 100)}% 赔付：接单人 ${settleAmount} 积分，发布者 ${refundAmount} 积分`;

  const publisherNotice = `平台已对该委托的纠纷作出判责：${reason}。资金处理：${fundText}。`;
  const receiverNotice = `平台已对该委托的纠纷作出判责：${reason}。资金处理：${fundText}。`;

  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [dispute.publisher_id, '纠纷处理结果通知', publisherNotice, 'dispute']
  );
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [dispute.receiver_id, '纠纷处理结果通知', receiverNotice, 'dispute']
  );

  await logOperation({
    req, module: '仲裁', action: '提交判责', targetType: 'dispute', targetId: id,
    before: { status: dispute.status, verdict: dispute.verdict },
    after: { status: 2, liable, fundMode, settleAmount, refundAmount, penalties },
    amount: Number((settleAmount + refundAmount).toFixed(2)), reason,
  });

  res.json({
    code: 0,
    data: {
      settleAmount,
      refundAmount,
      notifications: [
        { to: dispute.publisher_id, title: '纠纷处理结果通知', content: publisherNotice },
        { to: dispute.receiver_id, title: '纠纷处理结果通知', content: receiverNotice },
      ],
    },
    message: '判责已提交，双方已收到通知',
  });
}));

module.exports = router;
