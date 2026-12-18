// 闲置市场管理：列表 / 详情 / 平台下架 / 恢复 / 删除
const router = require('express').Router();
const { pool, query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { logOperation } = require('../utils/oplog');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

const STATUS_TEXT = { 0: '在售', 1: '已下架', 2: '平台下架' };

// 列表
router.get('/items', requirePerm('item:view'), asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const size = Math.min(100, Math.max(1, Number(req.query.size) || 20));
  const { keyword = '', category = '', status = '', amountMin = '', amountMax = '', startDate = '', endDate = '' } = req.query;

  const where = ['1=1'];
  const args = [];
  if (keyword.trim()) {
    where.push('(i.title LIKE ? OR i.description LIKE ? OR i.id = ?)');
    const like = `%${keyword.trim()}%`;
    args.push(like, like, Number(keyword) || 0);
  }
  if (category) { where.push('i.category = ?'); args.push(category); }
  if (status !== '') { where.push('i.status = ?'); args.push(Number(status)); }
  if (amountMin !== '') { where.push('i.price >= ?'); args.push(Number(amountMin)); }
  if (amountMax !== '') { where.push('i.price <= ?'); args.push(Number(amountMax)); }
  if (startDate) { where.push('i.created_at >= ?'); args.push(`${startDate} 00:00:00`); }
  if (endDate) { where.push('i.created_at <= ?'); args.push(`${endDate} 23:59:59`); }

  const whereSql = where.join(' AND ');
  const counts = await query(`SELECT COUNT(*) total FROM items i WHERE ${whereSql}`, args);
  const list = await query(
    `SELECT i.id, i.title, i.price, i.original_price, i.category, i.condition_level, i.condition_custom,
            i.images, i.status, i.views, i.created_at, i.offline_reason, i.user_id,
            u.nickname seller_name, u.avatar seller_avatar, u.student_no seller_no, u.credit_score seller_credit
     FROM items i LEFT JOIN users u ON i.user_id = u.id
     WHERE ${whereSql}
     ORDER BY FIELD(i.status, 0, 2, 1), i.created_at DESC
     LIMIT ? OFFSET ?`,
    [...args, size, (page - 1) * size]
  );

  res.json({
    code: 0,
    data: {
      total: counts[0].total,
      page,
      size,
      list: list.map((i) => ({
        ...i,
        price: Number(i.price),
        original_price: Number(i.original_price),
        status_text: STATUS_TEXT[i.status] || '未知',
        cover: String(i.images || '').split(',')[0] || '',
        images: String(i.images || '').split(',').filter(Boolean),
      })),
    },
  });
}));

// 详情
router.get('/items/:id', requirePerm('item:view'), asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT i.*, u.nickname seller_name, u.avatar seller_avatar, u.student_no seller_no,
            u.credit_score seller_credit, u.campus seller_campus, u.phone seller_phone
     FROM items i LEFT JOIN users u ON i.user_id = u.id WHERE i.id = ?`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ code: 404, message: '商品不存在' });

  const item = rows[0];
  const [favorite] = await query('SELECT COUNT(*) c FROM item_favorites WHERE item_id = ?', [item.id]);
  const reports = await query(
    `SELECT id, type, status, LEFT(content_snapshot, 80) snapshot, created_at
     FROM reports WHERE target_type = 'item' AND target_id = ? ORDER BY created_at DESC LIMIT 5`,
    [item.id]
  );

  res.json({
    code: 0,
    data: {
      item: {
        ...item,
        price: Number(item.price),
        original_price: Number(item.original_price),
        status_text: STATUS_TEXT[item.status] || '未知',
        images: String(item.images || '').split(',').filter(Boolean),
      },
      favoriteCount: favorite.c,
      reports,
    },
  });
}));

// 平台下架
router.post('/items/:id/offline', requirePerm('item:offline'), asyncHandler(async (req, res) => {
  const reason = String(req.body?.reason || '').trim();
  if (!reason) return res.status(400).json({ code: 400, message: '请填写下架原因' });

  const rows = await query('SELECT id, user_id, title, status FROM items WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '商品不存在' });
  const item = rows[0];
  if (Number(item.status) === 2) return res.status(400).json({ code: 400, message: '该商品已处于平台下架状态' });

  await query(
    'UPDATE items SET status = 2, offline_reason = ?, offline_by = ?, offline_at = NOW() WHERE id = ?',
    [reason, req.admin.id, item.id]
  );
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [item.user_id, '闲置商品已被下架', `你发布的「${item.title}」因「${reason}」已被平台下架，可修改后重新发布。`, 'item']
  );
  await logOperation({
    req, module: '闲置市场', action: '下架商品', targetType: 'item', targetId: item.id,
    before: { status: item.status }, after: { status: 2 }, reason,
  });

  res.json({ code: 0, data: { id: item.id }, message: '已下架' });
}));

// 批量下架
router.post('/items/batch/offline', requirePerm('item:offline'), asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  const reason = String(req.body?.reason || '').trim();
  if (!ids.length) return res.status(400).json({ code: 400, message: '请选择要下架的商品' });
  if (!reason) return res.status(400).json({ code: 400, message: '请填写下架原因' });

  const rows = await query(
    `SELECT id, user_id, title FROM items WHERE id IN (${ids.map(() => '?').join(',')}) AND status <> 2`,
    ids
  );
  for (const item of rows) {
    await query(
      'UPDATE items SET status = 2, offline_reason = ?, offline_by = ?, offline_at = NOW() WHERE id = ?',
      [reason, req.admin.id, item.id]
    );
    await query(
      'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
      [item.user_id, '闲置商品已被下架', `你发布的「${item.title}」因「${reason}」已被平台下架。`, 'item']
    );
  }
  await logOperation({
    req, module: '闲置市场', action: '批量下架', targetType: 'item', targetId: ids.join(','),
    after: { count: rows.length }, reason,
  });

  res.json({ code: 0, data: { count: rows.length }, message: `已下架 ${rows.length} 件` });
}));

// 恢复上架
router.post('/items/:id/restore', requirePerm('item:offline'), asyncHandler(async (req, res) => {
  const rows = await query('SELECT id, title, status FROM items WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '商品不存在' });
  const item = rows[0];
  if (Number(item.status) === 0) return res.status(400).json({ code: 400, message: '该商品已在售' });

  await query(
    'UPDATE items SET status = 0, offline_reason = "", offline_by = NULL, offline_at = NULL WHERE id = ?',
    [item.id]
  );
  await logOperation({
    req, module: '闲置市场', action: '恢复上架', targetType: 'item', targetId: item.id,
    before: { status: item.status }, after: { status: 0 },
  });

  res.json({ code: 0, data: { id: item.id }, message: '已恢复上架' });
}));

// 删除
router.delete('/items/:id', requirePerm('item:delete'), asyncHandler(async (req, res) => {
  const rows = await query('SELECT id, title, status FROM items WHERE id = ?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ code: 404, message: '商品不存在' });

  await query('DELETE FROM item_favorites WHERE item_id = ?', [req.params.id]);
  await query('DELETE FROM items WHERE id = ?', [req.params.id]);
  await logOperation({
    req, module: '闲置市场', action: '删除商品', targetType: 'item', targetId: rows[0].id,
    before: { title: rows[0].title, status: rows[0].status }, reason: req.body?.reason || '违规内容清理',
  });

  res.json({ code: 0, data: { id: Number(req.params.id) }, message: '已删除' });
}));

module.exports = router;
