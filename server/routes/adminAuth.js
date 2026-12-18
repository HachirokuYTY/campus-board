// 管理后台登录：图形验证码 + 账号密码（scrypt）
const router = require('express').Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { logOperation } = require('../utils/oplog');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const captchaStore = new Map(); // captchaId -> { code, expire }

function randomCode(len) {
  let out = '';
  const bytes = crypto.randomBytes(len);
  for (let i = 0; i < len; i++) out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  return out;
}

// 生成带干扰线与旋转字符的 SVG 验证码
function buildCaptchaSvg(code) {
  const chars = code
    .split('')
    .map((c, i) => {
      const x = 18 + i * 26;
      const y = 32 + Math.floor(Math.random() * 6) - 3;
      const rot = Math.floor(Math.random() * 30) - 15;
      return `<text x="${x}" y="${y}" font-size="26" font-weight="700" fill="#FF7A45"
        font-family="Menlo,Consolas,monospace" transform="rotate(${rot} ${x} ${y})">${c}</text>`;
    })
    .join('');

  const lines = Array.from({ length: 4 })
    .map(() => {
      const x1 = Math.random() * 120;
      const y1 = Math.random() * 44;
      const x2 = Math.random() * 120;
      const y2 = Math.random() * 44;
      return `<line x1="${x1.toFixed(0)}" y1="${y1.toFixed(0)}" x2="${x2.toFixed(0)}" y2="${y2.toFixed(0)}"
        stroke="#FFB99A" stroke-width="1" />`;
    })
    .join('');

  const dots = Array.from({ length: 24 })
    .map(() => {
      const cx = (Math.random() * 120).toFixed(0);
      const cy = (Math.random() * 44).toFixed(0);
      return `<circle cx="${cx}" cy="${cy}" r="1" fill="#FFCFA8" />`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="44" viewBox="0 0 120 44">
    <rect width="120" height="44" rx="8" fill="#FFF1EA"/>${dots}${lines}${chars}</svg>`;
}

function cleanupCaptcha() {
  const now = Date.now();
  captchaStore.forEach((v, k) => {
    if (v.expire < now) captchaStore.delete(k);
  });
}

// 图形验证码
router.get('/captcha', (req, res) => {
  cleanupCaptcha();
  const code = randomCode(4);
  const captchaId = crypto.randomUUID();
  captchaStore.set(captchaId, { code, expire: Date.now() + 5 * 60 * 1000 });
  res.json({ code: 0, data: { captchaId, svg: buildCaptchaSvg(code) } });
});

// 登录
router.post('/login', asyncHandler(async (req, res) => {
  const { account = '', password = '', captchaId = '', captcha = '' } = req.body || {};

  if (!account.trim() || !password) {
    return res.status(400).json({ code: 400, message: '请输入账号和密码' });
  }

  const record = captchaStore.get(captchaId);
  if (!record || record.expire < Date.now() || record.code.toLowerCase() !== String(captcha).toLowerCase()) {
    captchaStore.delete(captchaId);
    return res.status(400).json({ code: 400, field: 'captcha', message: '验证码错误或已过期' });
  }
  captchaStore.delete(captchaId); // 一次性消费

  const rows = await query(
    `SELECT a.*, r.name AS role_name, r.perms, r.is_super
     FROM admins a LEFT JOIN admin_roles r ON a.role_code = r.code
     WHERE a.account = ?`,
    [account.trim()]
  );
  const admin = rows[0];
  if (!admin) {
    await logOperation({ req, module: '登录', action: '登录失败', reason: `账号不存在：${account}`, adminId: null, adminName: account });
    return res.status(401).json({ code: 401, field: 'account', message: '账号或密码错误' });
  }

  const hash = crypto.scryptSync(String(password), admin.password_salt, 64).toString('hex');
  if (hash !== admin.password_hash) {
    await logOperation({ req, module: '登录', action: '登录失败', reason: '密码错误', adminId: admin.id, adminName: admin.name });
    return res.status(401).json({ code: 401, field: 'password', message: '账号或密码错误' });
  }

  if (Number(admin.status) !== 1) {
    await logOperation({ req, module: '登录', action: '登录被拒', reason: '账号已停用', adminId: admin.id, adminName: admin.name });
    return res.status(403).json({ code: 403, field: 'account', message: '账号已停用，请联系超级管理员' });
  }

  const token = jwt.sign(
    { kind: 'admin', adminId: admin.id, roleCode: admin.role_code },
    JWT_SECRET,
    { expiresIn: '8h' }
  );

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket.remoteAddress || '').replace('::ffff:', '');
  await query('UPDATE admins SET last_login_at = NOW(), last_login_ip = ? WHERE id = ?', [ip, admin.id]);
  await logOperation({ req, module: '登录', action: '登录成功', targetType: 'admin', targetId: admin.id, adminId: admin.id, adminName: admin.name });

  let perms = [];
  try {
    perms = JSON.parse(admin.perms || '[]');
  } catch (e) {
    perms = [];
  }

  res.json({
    code: 0,
    data: {
      token,
      admin: {
        id: admin.id,
        account: admin.account,
        name: admin.name,
        roleCode: admin.role_code,
        roleName: admin.role_name || admin.role_code,
      },
      perms,
      isSuper: Number(admin.is_super) === 1,
    },
  });
}));

// 当前登录信息
router.get('/me', adminAuth, asyncHandler(async (req, res) => {
  res.json({ code: 0, data: req.admin });
}));

// 修改密码
router.post('/password', adminAuth, asyncHandler(async (req, res) => {
  const { oldPassword = '', newPassword = '' } = req.body || {};
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ code: 400, message: '请填写原密码与新密码' });
  }
  if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
    return res.status(400).json({ code: 400, message: '新密码至少 8 位，且需包含字母和数字' });
  }

  const rows = await query('SELECT password_hash, password_salt FROM admins WHERE id = ?', [req.admin.id]);
  const admin = rows[0];
  if (!admin) return res.status(404).json({ code: 404, message: '账号不存在' });

  const hash = crypto.scryptSync(String(oldPassword), admin.password_salt, 64).toString('hex');
  if (hash !== admin.password_hash) {
    return res.status(400).json({ code: 400, message: '原密码不正确' });
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const newHash = crypto.scryptSync(String(newPassword), salt, 64).toString('hex');
  await query('UPDATE admins SET password_hash = ?, password_salt = ? WHERE id = ?', [newHash, salt, req.admin.id]);
  await logOperation({ req, module: '系统', action: '修改密码', targetType: 'admin', targetId: req.admin.id });

  res.json({ code: 0, message: '密码已更新，请重新登录' });
}));

// 登出（JWT 无状态，仅记录日志）
router.post('/logout', adminAuth, asyncHandler(async (req, res) => {
  await logOperation({ req, module: '登录', action: '退出登录', targetType: 'admin', targetId: req.admin.id });
  res.json({ code: 0, message: '已退出登录' });
}));

module.exports = router;
