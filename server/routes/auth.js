const router = require('express').Router();
const axios = require('axios');
const jwt = require('jsonwebtoken');
const { transaction } = require('../utils/db');
const { changeBalance } = require('../utils/balance');
const asyncHandler = require('../utils/asyncHandler');

const STARTER_POINTS = 100;

router.post('/login', asyncHandler(async (req, res) => {
  const { code } = req.body || {};
  if (typeof code !== 'string' || !code.trim() || code.length > 128) {
    return res.status(400).json({ code: 400, message: '请提供微信登录凭证' });
  }

  let openid;
  try {
    const response = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
      timeout: 8000,
      params: {
        appid: process.env.WX_APPID,
        secret: process.env.WX_SECRET,
        js_code: code,
        grant_type: 'authorization_code',
      },
    });
    openid = response.data?.openid;
  } catch {
    return res.status(502).json({ code: 502, message: '微信登录暂时不可用，请稍后重试' });
  }
  if (typeof openid !== 'string' || openid.length === 0 || openid.length > 64) {
    return res.status(401).json({ code: 401, message: '微信登录凭证无效，请重新登录' });
  }

  const user = await transaction(async conn => {
    const [result] = await conn.query('INSERT IGNORE INTO users (openid) VALUES (?)', [openid]);
    if (result.affectedRows === 1) {
      await changeBalance(conn, result.insertId, STARTER_POINTS, 'welcome', { remark: '新用户互助积分' });
    }
    const [[user]] = await conn.query(
      'SELECT id, nickname, avatar, school, department, verified, balance, rating, growth, member_level FROM users WHERE openid = ?',
      [openid]
    );
    return user;
  });
  const token = jwt.sign({ kind: 'user', uid: user.id }, process.env.JWT_SECRET, { expiresIn: '7d', algorithm: 'HS256' });
  res.json({ code: 0, data: { token, user } });
}));

module.exports = router;
