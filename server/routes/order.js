const router = require('express').Router();
const { query } = require('../utils/db');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// 我的订单列表（托管记录）
router.get('/', auth, asyncHandler(async (req, res) => {
  const rows = await query(
    'SELECT o.*, t.title FROM orders o LEFT JOIN tasks t ON o.task_id = t.id WHERE o.publisher_id = ? OR o.receiver_id = ? ORDER BY o.created_at DESC',
    [req.userId, req.userId]
  );
  res.json({ code: 0, data: rows });
}));

// 余额流水（分页）
router.get('/balance-logs', auth, asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(50, Math.max(1, Number(req.query.size) || 20));
  const type = String(req.query.type || '').trim();

  const where = ['user_id = ?'];
  const params = [req.userId];
  if (type) {
    where.push('type = ?');
    params.push(type);
  }

  const total = (await query(`SELECT COUNT(*) c FROM balance_logs WHERE ${where.join(' AND ')}`, params))[0].c;
  const rows = await query(
    `SELECT * FROM balance_logs WHERE ${where.join(' AND ')}
     ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, size, (page - 1) * size]
  );

  res.json({ code: 0, data: { list: rows, total: Number(total), page, size } });
}));

module.exports = router;
