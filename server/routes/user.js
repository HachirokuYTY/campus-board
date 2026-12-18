const router = require('express').Router();
const { query } = require('../utils/db');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// 当前用户信息
router.get('/info', auth, asyncHandler(async (req, res) => {
  const rows = await query(
    'SELECT id, nickname, avatar, real_name, student_no, school, department, verified, balance, rating, growth, member_level, role, created_at FROM users WHERE id = ?',
    [req.userId]
  );
  if (!rows[0]) return res.status(404).json({ code: 404, message: '用户不存在' });
  res.json({ code: 0, data: rows[0] });
}));

// 更新昵称/头像（只更新传入的字段，避免互相覆盖）
router.put('/info', auth, asyncHandler(async (req, res) => {
  const { nickname, avatar } = req.body;
  const fields = [];
  const params = [];
  if (nickname !== undefined && nickname !== null) {
    const old = (await query('SELECT nickname FROM users WHERE id = ?', [req.userId]))[0];
    if (old && old.nickname !== nickname) {
      await query('INSERT INTO user_name_history (user_id, old_nickname, new_nickname) VALUES (?,?,?)', [req.userId, old.nickname, nickname]);
    }
    fields.push('nickname = ?');
    params.push(nickname);
  }
  if (avatar !== undefined && avatar !== null) {
    fields.push('avatar = ?');
    params.push(avatar);
  }
  if (fields.length === 0) {
    return res.status(400).json({ code: 400, message: '没有需要更新的内容' });
  }
  params.push(req.userId);
  await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
  res.json({ code: 0, message: '更新成功' });
}));

// 按公开昵称搜索
router.get('/search', asyncHandler(async (req, res) => {
  const { keyword } = req.query;
  if (!keyword || !keyword.trim()) {
    return res.json({ code: 0, data: [] });
  }
  const kw = `%${keyword.trim()}%`;
  const rows = await query(
    'SELECT id, nickname, avatar, school, department, rating FROM users WHERE nickname LIKE ? ORDER BY id LIMIT 20',
    [kw]
  );
  res.json({ code: 0, data: rows });
}));

module.exports = router;
