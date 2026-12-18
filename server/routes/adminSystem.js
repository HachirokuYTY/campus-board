// 系统管理：管理员账号 / 角色权限 / 参数配置
const crypto = require('crypto');
const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { logOperation } = require('../utils/oplog');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

function makePassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { hash, salt };
}

function validPassword(pwd) {
  return typeof pwd === 'string' && pwd.length >= 8 && /[A-Za-z]/.test(pwd) && /\d/.test(pwd);
}

// ---------------- 管理员 ----------------
router.get('/system/admins', requirePerm('system:admin'), asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT a.id, a.account, a.name, a.role_code, a.status, a.last_login_at, a.last_login_ip, a.created_at,
            r.name role_name, r.is_super
     FROM admins a LEFT JOIN admin_roles r ON a.role_code = r.code ORDER BY a.id ASC`
  );
  res.json({ code: 0, data: rows });
}));

router.post('/system/admins', requirePerm('system:admin'), asyncHandler(async (req, res) => {
  const body = req.body || {};
  const account = String(body.account || '').trim();
  const name = String(body.name || '').trim();
  const roleCode = String(body.role_code || '').trim();
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(account)) {
    return res.status(400).json({ code: 400, message: '账号需为 3-20 位字母、数字或下划线' });
  }
  if (!name) return res.status(400).json({ code: 400, message: '请填写姓名' });
  if (!validPassword(body.password)) {
    return res.status(400).json({ code: 400, message: '密码至少 8 位，且包含字母与数字' });
  }
  const roles = await query('SELECT code FROM admin_roles WHERE code = ?', [roleCode]);
  if (!roles.length) return res.status(400).json({ code: 400, message: '角色不存在' });
  const exists = await query('SELECT id FROM admins WHERE account = ?', [account]);
  if (exists.length) return res.status(400).json({ code: 400, message: '该账号已存在' });

  const { hash, salt } = makePassword(body.password);
  const result = await query(
    'INSERT INTO admins (account, password_hash, password_salt, name, role_code, status) VALUES (?,?,?,?,?,1)',
    [account, hash, salt, name, roleCode]
  );
  await logOperation({
    req, module: '系统管理', action: '新增管理员', targetType: 'admin', targetId: result.insertId,
    after: { account, name, roleCode },
  });

  res.json({ code: 0, data: { id: result.insertId }, message: '已创建' });
}));

router.put('/system/admins/:id', requirePerm('system:admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const rows = await query('SELECT * FROM admins WHERE id = ?', [id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '管理员不存在' });
  const old = rows[0];
  const body = req.body || {};

  if (id === req.admin.id && Number(body.status) === 0) {
    return res.status(400).json({ code: 400, message: '不能停用当前登录账号' });
  }
  const roleCode = body.role_code ?? old.role_code;
  const roles = await query('SELECT code FROM admin_roles WHERE code = ?', [roleCode]);
  if (!roles.length) return res.status(400).json({ code: 400, message: '角色不存在' });
  const name = String(body.name ?? old.name).trim();
  if (!name) return res.status(400).json({ code: 400, message: '请填写姓名' });
  const status = body.status === undefined ? old.status : Number(body.status) ? 1 : 0;

  await query('UPDATE admins SET name = ?, role_code = ?, status = ? WHERE id = ?', [name, roleCode, status, id]);
  await logOperation({
    req, module: '系统管理', action: '编辑管理员', targetType: 'admin', targetId: id,
    before: { name: old.name, role_code: old.role_code, status: old.status },
    after: { name, role_code: roleCode, status },
  });

  res.json({ code: 0, data: { id }, message: '已保存' });
}));

router.post('/system/admins/:id/password', requirePerm('system:admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const rows = await query('SELECT id, account FROM admins WHERE id = ?', [id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '管理员不存在' });
  if (!validPassword(req.body?.password)) {
    return res.status(400).json({ code: 400, message: '密码至少 8 位，且包含字母与数字' });
  }

  const { hash, salt } = makePassword(req.body.password);
  await query('UPDATE admins SET password_hash = ?, password_salt = ? WHERE id = ?', [hash, salt, id]);
  await logOperation({
    req, module: '系统管理', action: '重置密码', targetType: 'admin', targetId: id,
    before: { account: rows[0].account }, reason: '管理员重置密码',
  });

  res.json({ code: 0, data: { id }, message: '密码已重置' });
}));

router.delete('/system/admins/:id', requirePerm('system:admin'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.admin.id) return res.status(400).json({ code: 400, message: '不能删除当前登录账号' });

  const rows = await query('SELECT * FROM admins WHERE id = ?', [id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '管理员不存在' });
  if (rows[0].role_code === 'super') {
    const supers = await query("SELECT COUNT(*) c FROM admins WHERE role_code = 'super'");
    if (supers[0].c <= 1) return res.status(400).json({ code: 400, message: '至少保留一个超级管理员' });
  }

  await query('DELETE FROM admins WHERE id = ?', [id]);
  await logOperation({
    req, module: '系统管理', action: '删除管理员', targetType: 'admin', targetId: id,
    before: { account: rows[0].account, role: rows[0].role_code }, reason: '管理员删除',
  });

  res.json({ code: 0, data: { id }, message: '已删除' });
}));

// ---------------- 角色 ----------------
router.get('/system/roles', requirePerm('system:role'), asyncHandler(async (req, res) => {
  const roles = await query('SELECT * FROM admin_roles ORDER BY is_super DESC, code ASC');
  const counts = await query('SELECT role_code, COUNT(*) c FROM admins GROUP BY role_code');
  const map = {};
  for (const c of counts) map[c.role_code] = c.c;

  res.json({
    code: 0,
    data: roles.map((r) => {
      let perms = [];
      try { perms = JSON.parse(r.perms || '[]'); } catch (e) { perms = []; }
      return { ...r, is_super: Number(r.is_super), perms, adminCount: map[r.code] || 0 };
    }),
  });
}));

router.post('/system/roles', requirePerm('system:role'), asyncHandler(async (req, res) => {
  const body = req.body || {};
  const code = String(body.code || '').trim();
  const name = String(body.name || '').trim();
  const perms = Array.isArray(body.perms) ? body.perms.filter(Boolean) : [];
  if (!/^[a-z0-9_]{2,20}$/.test(code)) {
    return res.status(400).json({ code: 400, message: '角色标识需为 2-20 位小写字母、数字或下划线' });
  }
  if (!name) return res.status(400).json({ code: 400, message: '请填写角色名称' });
  if (!perms.length) return res.status(400).json({ code: 400, message: '请至少勾选一项权限' });

  const exists = await query('SELECT code FROM admin_roles WHERE code = ?', [code]);
  if (exists.length) return res.status(400).json({ code: 400, message: '角色标识已存在' });

  await query('INSERT INTO admin_roles (code, name, perms, is_super) VALUES (?,?,?,0)', [code, name, JSON.stringify(perms)]);
  await logOperation({
    req, module: '系统管理', action: '新增角色', targetType: 'role', targetId: code,
    after: { code, name, perms },
  });

  res.json({ code: 0, data: { code }, message: '已创建' });
}));

router.put('/system/roles/:code', requirePerm('system:role'), asyncHandler(async (req, res) => {
  const code = req.params.code;
  const rows = await query('SELECT * FROM admin_roles WHERE code = ?', [code]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '角色不存在' });
  const old = rows[0];
  if (Number(old.is_super) === 1) {
    return res.status(400).json({ code: 400, message: '超级管理员的权限不可修改' });
  }

  const body = req.body || {};
  const name = String(body.name ?? old.name).trim();
  const perms = Array.isArray(body.perms) ? body.perms.filter(Boolean) : [];
  if (!name) return res.status(400).json({ code: 400, message: '请填写角色名称' });
  if (!perms.length) return res.status(400).json({ code: 400, message: '请至少勾选一项权限' });

  await query('UPDATE admin_roles SET name = ?, perms = ? WHERE code = ?', [name, JSON.stringify(perms), code]);
  await logOperation({
    req, module: '系统管理', action: '编辑角色权限', targetType: 'role', targetId: code,
    before: { name: old.name, perms: old.perms }, after: { name, perms },
  });

  res.json({ code: 0, data: { code }, message: '已保存' });
}));

router.delete('/system/roles/:code', requirePerm('system:role'), asyncHandler(async (req, res) => {
  const code = req.params.code;
  const rows = await query('SELECT * FROM admin_roles WHERE code = ?', [code]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '角色不存在' });
  if (Number(rows[0].is_super) === 1) return res.status(400).json({ code: 400, message: '超级管理员角色不可删除' });

  const used = await query('SELECT COUNT(*) c FROM admins WHERE role_code = ?', [code]);
  if (used[0].c > 0) return res.status(400).json({ code: 400, message: `该角色下还有 ${used[0].c} 个管理员，请先调整` });

  await query('DELETE FROM admin_roles WHERE code = ?', [code]);
  await logOperation({
    req, module: '系统管理', action: '删除角色', targetType: 'role', targetId: code,
    before: { name: rows[0].name }, reason: req.body?.reason || '角色删除',
  });

  res.json({ code: 0, data: { code }, message: '已删除' });
}));

// ---------------- 参数配置 ----------------
router.get('/system/configs', requirePerm('system:config'), asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM system_configs ORDER BY cfg_group ASC, id ASC');
  const groups = [];
  const map = {};
  for (const r of rows) {
    if (!map[r.cfg_group]) {
      map[r.cfg_group] = { group: r.cfg_group, items: [] };
      groups.push(map[r.cfg_group]);
    }
    map[r.cfg_group].items.push(r);
  }
  res.json({ code: 0, data: { groups, total: rows.length } });
}));

router.put('/system/configs', requirePerm('system:config'), asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (!items.length) return res.status(400).json({ code: 400, message: '没有需要保存的配置' });

  const before = [];
  for (const item of items) {
    const key = String(item.cfg_key || '');
    if (!key) continue;
    const rows = await query('SELECT * FROM system_configs WHERE cfg_key = ?', [key]);
    if (!rows.length) continue;
    before.push({ key, value: rows[0].value });
    await query('UPDATE system_configs SET value = ? WHERE cfg_key = ?', [String(item.value ?? ''), key]);
  }

  await logOperation({
    req, module: '系统管理', action: '更新参数', targetType: 'config', targetId: 'batch',
    before: JSON.stringify(before).slice(0, 1000), after: JSON.stringify(items).slice(0, 1000),
    reason: '参数配置保存',
  });

  res.json({ code: 0, data: { count: items.length }, message: '已保存' });
}));

module.exports = router;
