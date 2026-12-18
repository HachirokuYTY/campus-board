// 内容运营：轮播图 / 公告的增删改查与上下架
const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { logOperation } = require('../utils/oplog');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

const TYPE_TEXT = { banner: '轮播图', notice: '公告' };
const STATUS_TEXT = { 0: '草稿', 1: '已发布', 2: '已下线' };

function normalize(row) {
  return {
    ...row,
    type_text: TYPE_TEXT[row.type] || row.type,
    status_text: STATUS_TEXT[row.status] || '未知',
    cover: row.cover || '',
  };
}

// 列表
router.get('/contents', requirePerm('ops:view'), asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(100, Math.max(1, Number(req.query.size) || 20));
  const { type = '', status = '', keyword = '' } = req.query;

  const where = ['1=1'];
  const args = [];
  if (type) { where.push('type = ?'); args.push(type); }
  if (status !== '') { where.push('status = ?'); args.push(Number(status)); }
  if (keyword.trim()) { where.push('title LIKE ?'); args.push(`%${keyword.trim()}%`); }
  const whereSql = where.join(' AND ');

  const counts = await query(`SELECT COUNT(*) total FROM contents WHERE ${whereSql}`, args);
  const list = await query(
    `SELECT * FROM contents WHERE ${whereSql} ORDER BY FIELD(status, 1, 0, 2), sort ASC, created_at DESC LIMIT ? OFFSET ?`,
    [...args, size, (page - 1) * size]
  );

  res.json({ code: 0, data: { total: counts[0].total, page, size, list: list.map(normalize) } });
}));

// 新增
router.post('/contents', requirePerm('ops:edit'), asyncHandler(async (req, res) => {
  const body = req.body || {};
  const type = ['banner', 'notice'].includes(body.type) ? body.type : 'notice';
  const title = String(body.title || '').trim();
  if (!title) return res.status(400).json({ code: 400, message: '请填写标题' });
  if (type === 'banner' && !String(body.cover || '').trim()) {
    return res.status(400).json({ code: 400, message: '轮播图需要上传封面图' });
  }

  const result = await query(
    `INSERT INTO contents (type, title, cover, link, content, sort, status, start_at, end_at)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [
      type, title, String(body.cover || ''), String(body.link || ''), String(body.content || ''),
      Number(body.sort) || 0, Number(body.status) || 0,
      body.start_at || null, body.end_at || null,
    ]
  );
  await logOperation({
    req, module: '内容运营', action: '新增内容', targetType: 'content', targetId: result.insertId,
    after: { type, title, status: Number(body.status) || 0 },
  });

  res.json({ code: 0, data: { id: result.insertId }, message: '已创建' });
}));

// 编辑
router.put('/contents/:id', requirePerm('ops:edit'), asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM contents WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '内容不存在' });
  const old = rows[0];
  const body = req.body || {};
  const title = String(body.title ?? old.title).trim();
  if (!title) return res.status(400).json({ code: 400, message: '请填写标题' });

  await query(
    `UPDATE contents SET type=?, title=?, cover=?, link=?, content=?, sort=?, status=?, start_at=?, end_at=? WHERE id=?`,
    [
      ['banner', 'notice'].includes(body.type) ? body.type : old.type,
      title,
      String(body.cover ?? old.cover),
      String(body.link ?? old.link),
      String(body.content ?? old.content ?? ''),
      Number.isFinite(Number(body.sort)) ? Number(body.sort) : old.sort,
      body.status === undefined ? old.status : Number(body.status),
      body.start_at || null,
      body.end_at || null,
      old.id,
    ]
  );
  await logOperation({
    req, module: '内容运营', action: '编辑内容', targetType: 'content', targetId: old.id,
    before: { title: old.title, status: old.status }, after: { title, status: body.status ?? old.status },
  });

  res.json({ code: 0, data: { id: old.id }, message: '已保存' });
}));

// 上下架
router.post('/contents/:id/status', requirePerm('ops:edit'), asyncHandler(async (req, res) => {
  const status = Number(req.body?.status);
  if (![0, 1, 2].includes(status)) return res.status(400).json({ code: 400, message: '状态不合法' });

  const rows = await query('SELECT id, title, status FROM contents WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '内容不存在' });

  await query('UPDATE contents SET status = ? WHERE id = ?', [status, rows[0].id]);
  await logOperation({
    req, module: '内容运营', action: status === 1 ? '发布内容' : '下线内容', targetType: 'content',
    targetId: rows[0].id, before: { status: rows[0].status }, after: { status },
  });

  res.json({ code: 0, data: { id: rows[0].id, status }, message: status === 1 ? '已发布' : '已下线' });
}));

// 删除
router.delete('/contents/:id', requirePerm('ops:edit'), asyncHandler(async (req, res) => {
  const rows = await query('SELECT id, title, status FROM contents WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '内容不存在' });

  await query('DELETE FROM contents WHERE id = ?', [rows[0].id]);
  await logOperation({
    req, module: '内容运营', action: '删除内容', targetType: 'content', targetId: rows[0].id,
    before: { title: rows[0].title }, reason: req.body?.reason || '运营清理',
  });

  res.json({ code: 0, data: { id: rows[0].id }, message: '已删除' });
}));

module.exports = router;
