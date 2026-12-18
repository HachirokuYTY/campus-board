// PC 管理后台鉴权：独立于小程序用户 token（要求 payload.kind === 'admin'）
const jwt = require('jsonwebtoken');
const { query } = require('../utils/db');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;

function parsePerms(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

async function adminAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ code: 401, message: '未登录或登录已过期' });

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (e) {
    return res.status(401).json({ code: 401, message: '登录已过期，请重新登录' });
  }

  if (payload.kind !== 'admin') {
    return res.status(401).json({ code: 401, message: '请使用管理员账号登录' });
  }

  try {
    const rows = await query(
      `SELECT a.id, a.account, a.name, a.role_code, a.status, r.name AS role_name, r.perms, r.is_super
       FROM admins a LEFT JOIN admin_roles r ON a.role_code = r.code
       WHERE a.id = ?`,
      [payload.adminId]
    );
    const admin = rows[0];
    if (!admin) return res.status(401).json({ code: 401, message: '管理员账号不存在' });
    if (Number(admin.status) !== 1) {
      return res.status(403).json({ code: 403, message: '账号已停用，请联系超级管理员' });
    }

    req.admin = {
      id: admin.id,
      account: admin.account,
      name: admin.name,
      roleCode: admin.role_code,
      roleName: admin.role_name || admin.role_code,
      perms: parsePerms(admin.perms),
      isSuper: Number(admin.is_super) === 1,
    };
    next();
  } catch (e) {
    next(e);
  }
}

/** 按钮级权限校验：requirePerm('user:export') */
adminAuth.requirePerm = code => (req, res, next) => {
  const admin = req.admin;
  if (!admin) return res.status(401).json({ code: 401, message: '未登录' });
  if (admin.isSuper || admin.perms.includes(code)) return next();
  return res.status(403).json({ code: 403, message: '无该操作权限', perm: code });
};

module.exports = adminAuth;
