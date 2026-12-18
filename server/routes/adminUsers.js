// 用户管理：列表 / 详情 / 六个 Tab / 警告 / 封禁 / 解封 / 信用分 / 导出
const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { logOperation } = require('../utils/oplog');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

const USER_FIELDS = `id, nickname, avatar, real_name, student_no, school, department, campus, phone,
  verified, balance, rating, growth, member_level, credit_score, ban_until, role, created_at`;

function buildWhere(q) {
  const where = ['1=1'];
  const params = [];

  if (q.keyword) {
    where.push('(nickname LIKE ? OR real_name LIKE ? OR student_no LIKE ? OR phone LIKE ? OR id = ?)');
    const kw = `%${q.keyword}%`;
    params.push(kw, kw, kw, kw, Number(q.keyword) || 0);
  }
  if (q.verified === '0' || q.verified === '1') {
    where.push('verified = ?');
    params.push(Number(q.verified));
  }
  if (q.memberLevel !== undefined && q.memberLevel !== '') {
    where.push('member_level = ?');
    params.push(Number(q.memberLevel));
  }
  if (q.status === 'banned') where.push('ban_until IS NOT NULL AND ban_until > NOW()');
  if (q.status === 'normal') where.push('(ban_until IS NULL OR ban_until <= NOW())');
  if (q.campus) {
    where.push('campus = ?');
    params.push(q.campus);
  }
  if (q.startDate) {
    where.push('created_at >= ?');
    params.push(q.startDate + ' 00:00:00');
  }
  if (q.endDate) {
    where.push('created_at <= ?');
    params.push(q.endDate + ' 23:59:59');
  }
  return { sql: where.join(' AND '), params };
}

// CSV 导出（必须放在 /:id 之前）
router.get('/users/export', requirePerm('user:export'), asyncHandler(async (req, res) => {
  const { sql, params } = buildWhere(req.query);
  const rows = await query(
    `SELECT id, nickname, real_name, student_no, phone, campus, department, verified, credit_score, balance, growth, member_level, ban_until, created_at
     FROM users WHERE ${sql} ORDER BY id DESC LIMIT 5000`,
    params
  );
  const header = ['用户ID', '昵称', '真实姓名', '学号', '手机号', '校区', '院系', '认证状态', '信用分', '余额(元)', '成长值', '会员等级', '封禁至', '注册时间'];
  const lines = [header.join(',')];
  rows.forEach(u => {
    const cells = [
      u.id,
      u.nickname,
      u.real_name,
      u.student_no,
      u.phone,
      u.campus,
      u.department,
      Number(u.verified) === 1 ? '已认证' : '未认证',
      u.credit_score,
      u.balance,
      u.growth,
      ['普通', '银牌', '金牌'][Number(u.member_level)] || '普通',
      u.ban_until || '',
      u.created_at,
    ];
    lines.push(cells.map(v => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`).join(','));
  });

  await logOperation({ req, module: '用户管理', action: '导出用户', targetType: 'user', reason: `导出 ${rows.length} 条` });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="users_${Date.now()}.csv"`);
  res.send('\ufeff' + lines.join('\r\n'));
}));

// 用户列表
router.get('/users', asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(100, Math.max(1, Number(req.query.size) || 20));
  const { sql, params } = buildWhere(req.query);

  const countRows = await query(`SELECT COUNT(*) AS total FROM users WHERE ${sql}`, params);
  const rows = await query(
    `SELECT ${USER_FIELDS} FROM users WHERE ${sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, size, (page - 1) * size]
  );

  res.json({
    code: 0,
    data: {
      total: Number(countRows[0].total),
      page,
      size,
      list: rows.map(u => ({
        ...u,
        status: u.ban_until && new Date(u.ban_until) > new Date() ? 'banned' : 'normal',
      })),
    },
  });
}));

// 用户详情（含聚合统计）
router.get('/users/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const rows = await query(`SELECT ${USER_FIELDS} FROM users WHERE id = ?`, [id]);
  const user = rows[0];
  if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });

  const stats = await query(
    `SELECT
       (SELECT COUNT(*) FROM tasks WHERE publisher_id = ?) AS published,
       (SELECT COUNT(*) FROM tasks WHERE receiver_id = ?) AS received,
       (SELECT COUNT(*) FROM orders WHERE publisher_id = ? OR receiver_id = ?) AS orderCount,
       (SELECT COUNT(*) FROM disputes WHERE publisher_id = ? OR receiver_id = ?) AS disputeCount,
       (SELECT COUNT(*) FROM reports WHERE reporter_id = ?) AS reportCount,
       (SELECT COUNT(*) FROM reviews WHERE reviewee_id = ?) AS reviewCount
    `,
    [id, id, id, id, id, id, id, id]
  );

  res.json({ code: 0, data: { user, stats: stats[0] } });
}));

// 详情抽屉各 Tab
router.get('/users/:id/tabs', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const tab = req.query.tab || 'flows';

  if (tab === 'flows') {
    const rows = await query(
      `SELECT o.id, o.order_no, o.amount, o.status, o.paid_at, o.settled_at, t.title,
              CASE WHEN o.publisher_id = ? THEN '支出托管' ELSE '接单收入' END AS direction
       FROM orders o LEFT JOIN tasks t ON o.task_id = t.id
       WHERE o.publisher_id = ? OR o.receiver_id = ?
       ORDER BY o.created_at DESC LIMIT 100`,
      [id, id, id]
    );
    return res.json({ code: 0, data: rows });
  }

  if (tab === 'published' || tab === 'received') {
    const col = tab === 'published' ? 'publisher_id' : 'receiver_id';
    const rows = await query(
      `SELECT id, title, budget, status, review_status, tags, created_at, finished_at
       FROM tasks WHERE ${col} = ? ORDER BY created_at DESC LIMIT 100`,
      [id]
    );
    return res.json({ code: 0, data: rows });
  }

  if (tab === 'penalties') {
    const rows = await query(
      `SELECT id, admin_name, module, action, reason, amount, created_at
       FROM operation_logs
       WHERE target_type = 'user' AND target_id = ?
       ORDER BY created_at DESC LIMIT 100`,
      [String(id)]
    );
    return res.json({ code: 0, data: rows });
  }

  if (tab === 'verify') {
    const rows = await query(
      'SELECT * FROM verification_requests WHERE user_id = ? ORDER BY submitted_at DESC',
      [id]
    );
    return res.json({ code: 0, data: rows });
  }

  res.status(400).json({ code: 400, message: '未知的 Tab：' + tab });
}));

// 警告
router.post('/users/:id/warn', requirePerm('user:edit'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const reason = String((req.body && req.body.reason) || '').trim();
  if (!reason) return res.status(400).json({ code: 400, message: '请填写警告原因' });

  const users = await query('SELECT id, nickname FROM users WHERE id = ?', [id]);
  if (!users[0]) return res.status(404).json({ code: 404, message: '用户不存在' });

  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [id, '收到一条平台警告', `原因：${reason}\n请注意遵守《校园委托平台规则》，多次违规将影响信用分与账号使用。`, 'warn']
  );
  await logOperation({ req, module: '用户管理', action: '警告', targetType: 'user', targetId: id, reason });

  res.json({ code: 0, message: '已发送警告通知' });
}));

// 封禁
router.post('/users/:id/ban', requirePerm('user:edit'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const days = Math.min(365, Math.max(1, Number(req.body && req.body.days) || 7));
  const reason = String((req.body && req.body.reason) || '').trim();
  if (!reason) return res.status(400).json({ code: 400, message: '封禁必须填写原因' });

  const rows = await query('SELECT id, nickname, role, ban_until FROM users WHERE id = ?', [id]);
  const user = rows[0];
  if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });
  if (Number(user.role) === 1) return res.status(400).json({ code: 400, message: '不能封禁管理员账号' });

  await query('UPDATE users SET ban_until = DATE_ADD(NOW(), INTERVAL ? DAY) WHERE id = ?', [days, id]);
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [id, '账号被封禁', `你的账号因「${reason}」被封禁 ${days} 天，期间无法发布与接单，如有异议可联系客服申诉。`, 'ban']
  );
  await logOperation({
    req, module: '用户管理', action: '封禁账号', targetType: 'user', targetId: id,
    before: { ban_until: user.ban_until }, after: { days }, reason,
  });

  res.json({ code: 0, message: `已封禁 ${days} 天` });
}));

// 解封
router.post('/users/:id/unban', requirePerm('user:edit'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const reason = String((req.body && req.body.reason) || '').trim();
  if (!reason) return res.status(400).json({ code: 400, message: '解封必须填写原因' });

  const rows = await query('SELECT id, ban_until FROM users WHERE id = ?', [id]);
  if (!rows[0]) return res.status(404).json({ code: 404, message: '用户不存在' });

  await query('UPDATE users SET ban_until = NULL WHERE id = ?', [id]);
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [id, '账号已解封', '你的账号已解除封禁，可以正常发布委托与接单了，请遵守平台规则。', 'unban']
  );
  await logOperation({
    req, module: '用户管理', action: '解除封禁', targetType: 'user', targetId: id,
    before: { ban_until: rows[0].ban_until }, after: { ban_until: null }, reason,
  });

  res.json({ code: 0, message: '已解封' });
}));

// 信用分调整
router.post('/users/:id/credit', requirePerm('user:edit'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const delta = Number(req.body && req.body.delta);
  const reason = String((req.body && req.body.reason) || '').trim();
  if (!delta || Number.isNaN(delta)) return res.status(400).json({ code: 400, message: '请填写分值变更' });
  if (!reason) return res.status(400).json({ code: 400, message: '信用分调整必须填写原因' });

  const rows = await query('SELECT id, credit_score FROM users WHERE id = ?', [id]);
  const user = rows[0];
  if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });

  const before = Number(user.credit_score);
  const after = Math.min(150, Math.max(0, before + delta));
  await query('UPDATE users SET credit_score = ? WHERE id = ?', [after, id]);
  await logOperation({
    req, module: '用户管理', action: '信用分调整', targetType: 'user', targetId: id,
    before: { credit_score: before }, after: { credit_score: after }, reason,
  });

  res.json({ code: 0, data: { before, after }, message: `信用分 ${before} → ${after}` });
}));

module.exports = router;
