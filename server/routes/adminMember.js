// 成长会员：等级配置与分布统计
const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { logOperation } = require('../utils/oplog');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

function parsePerks(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const v = JSON.parse(raw || '[]');
    return Array.isArray(v) ? v : [];
  } catch (e) {
    return [];
  }
}

// 等级列表
router.get('/member/levels', requirePerm('member:view'), asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM member_levels ORDER BY level ASC');
  res.json({
    code: 0,
    data: rows.map((r) => ({ ...r, discount: Number(r.discount), perks: parsePerks(r.perks) })),
  });
}));

// 编辑等级
router.put('/member/levels/:level', requirePerm('member:edit'), asyncHandler(async (req, res) => {
  const level = Number(req.params.level);
  const rows = await query('SELECT * FROM member_levels WHERE level = ?', [level]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '等级不存在' });
  const old = rows[0];
  const body = req.body || {};

  const name = String(body.name ?? old.name).trim();
  if (!name) return res.status(400).json({ code: 400, message: '请填写等级名称' });
  const minGrowth = Number.isFinite(Number(body.min_growth)) ? Math.max(0, Number(body.min_growth)) : old.min_growth;
  const discount = Number.isFinite(Number(body.discount)) ? Math.min(1, Math.max(0.5, Number(body.discount))) : Number(old.discount);
  const perks = Array.isArray(body.perks) ? body.perks.map((p) => String(p).trim()).filter(Boolean) : parsePerks(old.perks);
  const status = body.status === undefined ? old.status : Number(body.status) ? 1 : 0;

  await query(
    'UPDATE member_levels SET name = ?, min_growth = ?, discount = ?, perks = ?, status = ? WHERE level = ?',
    [name, minGrowth, discount, JSON.stringify(perks), status, level]
  );
  await logOperation({
    req, module: '成长会员', action: '编辑等级', targetType: 'member_level', targetId: level,
    before: { name: old.name, min_growth: old.min_growth, discount: Number(old.discount) },
    after: { name, min_growth: minGrowth, discount },
  });

  res.json({ code: 0, data: { level }, message: '已保存' });
}));

// 分布统计
router.get('/member/stats', requirePerm('member:view'), asyncHandler(async (req, res) => {
  const levels = await query('SELECT * FROM member_levels ORDER BY level ASC');
  const dist = await query('SELECT member_level, COUNT(*) c FROM users GROUP BY member_level');
  const total = await query('SELECT COUNT(*) c FROM users');
  const growth = await query(
    'SELECT IFNULL(AVG(growth),0) avg, IFNULL(MAX(growth),0) max, IFNULL(SUM(growth),0) sum FROM users'
  );
  const top = await query(
    `SELECT id, nickname, avatar, growth, member_level, credit_score FROM users ORDER BY growth DESC LIMIT 10`
  );
  const recent = await query(
    `SELECT COUNT(*) c FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`
  );

  const distMap = {};
  for (const d of dist) distMap[d.member_level] = d.c;

  res.json({
    code: 0,
    data: {
      total: total[0].c,
      recentNew: recent[0].c,
      growth: { avg: Math.round(Number(growth[0].avg)), max: growth[0].max, sum: Number(growth[0].sum) },
      levels: levels.map((l) => ({
        ...l,
        discount: Number(l.discount),
        perks: parsePerks(l.perks),
        count: distMap[l.level] || 0,
        ratio: total[0].c ? Number(((distMap[l.level] || 0) / total[0].c * 100).toFixed(1)) : 0,
      })),
      top: top.map((u) => ({ ...u, growth: Number(u.growth) })),
    },
  });
}));

module.exports = router;
