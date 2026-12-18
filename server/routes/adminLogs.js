// 操作日志：只读审计
const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

function prettyJson(raw) {
  if (!raw) return '';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch (e) {
    return String(raw);
  }
}

// 列表
router.get('/system/logs', requirePerm('system:log'), asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(100, Math.max(1, Number(req.query.size) || 20));
  const { module = '', keyword = '', adminId = '', startDate = '', endDate = '' } = req.query;

  const where = ['1=1'];
  const args = [];
  if (module) { where.push('module = ?'); args.push(module); }
  if (adminId) { where.push('admin_id = ?'); args.push(Number(adminId)); }
  if (keyword.trim()) {
    where.push('(action LIKE ? OR target_id LIKE ? OR reason LIKE ? OR admin_name LIKE ?)');
    const like = `%${keyword.trim()}%`;
    args.push(like, like, like, like);
  }
  if (startDate) { where.push('created_at >= ?'); args.push(`${startDate} 00:00:00`); }
  if (endDate) { where.push('created_at <= ?'); args.push(`${endDate} 23:59:59`); }
  const whereSql = where.join(' AND ');

  const counts = await query(`SELECT COUNT(*) total FROM operation_logs WHERE ${whereSql}`, args);
  const list = await query(
    `SELECT id, admin_id, admin_name, module, action, target_type, target_id, amount, reason, ip, created_at
     FROM operation_logs WHERE ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...args, size, (page - 1) * size]
  );
  const modules = await query('SELECT DISTINCT module FROM operation_logs ORDER BY module');
  const admins = await query(
    `SELECT DISTINCT admin_id, admin_name FROM operation_logs WHERE admin_id IS NOT NULL ORDER BY admin_id`
  );

  res.json({
    code: 0,
    data: {
      total: counts[0].total,
      page,
      size,
      list: list.map((l) => ({ ...l, amount: l.amount === null ? null : Number(l.amount) })),
      modules: modules.map((m) => m.module),
      admins,
    },
  });
}));

// 详情
router.get('/system/logs/:id', requirePerm('system:log'), asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM operation_logs WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '日志不存在' });
  const log = rows[0];
  res.json({
    code: 0,
    data: {
      ...log,
      amount: log.amount === null ? null : Number(log.amount),
      before_text: prettyJson(log.before_json),
      after_text: prettyJson(log.after_json),
    },
  });
}));

module.exports = router;
