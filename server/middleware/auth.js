const jwt = require('jsonwebtoken');
const { query } = require('../utils/db');
require('dotenv').config();

// 鉴权中间件：验证 JWT + 检查封禁状态 + 设置用户角色
module.exports = async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ code: 401, message: '未登录' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    return res.status(401).json({ code: 401, message: '登录已过期，请重新登录' });
  }
  if (payload.kind !== 'user' || !Number.isSafeInteger(payload.uid)) {
    return res.status(401).json({ code: 401, message: '请使用微信登录' });
  }
  req.userId = payload.uid;

  try {
    const rows = await query('SELECT role, ban_until FROM users WHERE id = ?', [req.userId]);
    const user = rows[0];
    if (!user) return res.status(401).json({ code: 401, message: '用户不存在' });
    // 封禁检查
    if (user.ban_until && new Date(user.ban_until) > new Date()) {
      return res.status(403).json({ code: 403, message: '账号已被封禁，解封时间：' + user.ban_until });
    }
    req.userRole = Number(user.role) || 0;
    next();
  } catch (e) {
    next(e);
  }
};
