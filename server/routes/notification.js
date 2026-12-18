const router = require('express').Router();
const { query } = require('../utils/db');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// 我的通知列表
router.get('/', auth, asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [req.userId]);
  res.json({ code: 0, data: rows });
}));

// 未读数量
router.get('/unread', auth, asyncHandler(async (req, res) => {
  const rows = await query('SELECT COUNT(*) c FROM notifications WHERE user_id = ? AND is_read = 0', [req.userId]);
  res.json({ code: 0, data: { count: Number(rows[0].c) } });
}));

// 标记全部已读
router.post('/read', auth, asyncHandler(async (req, res) => {
  await query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.userId]);
  res.json({ code: 0, message: '已全部标记为已读' });
}));

module.exports = router;
