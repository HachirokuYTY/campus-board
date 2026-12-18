const router = require('express').Router();
const { query } = require('../utils/db');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { addGrowth } = require('../utils/growth');

// 成色映射
const CONDITIONS = { 1: '全新', 2: '几乎全新', 3: '轻微使用', 4: '明显使用' };

// 发布闲置物品
router.post('/', auth, asyncHandler(async (req, res) => {
  const {
    title, description, price, category = '', condition_level = 3,
    condition_custom = '', images = '', original_price = null,
  } = req.body;
  if (!title || !title.trim() || !description || !description.trim() || !price || Number(price) <= 0) {
    return res.status(400).json({ code: 400, message: '请填写完整的物品信息' });
  }
  const result = await query(
    `INSERT INTO items (user_id, title, description, price, category, condition_level, condition_custom, images, original_price)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [
      req.userId, title.trim(), description.trim(), Number(price), category,
      Number(condition_level), condition_custom, images,
      original_price === '' || original_price === null || original_price === undefined ? null : Number(original_price),
    ]
  );
  await addGrowth(req.userId, 'publish_item', 5);
  res.json({ code: 0, data: { itemId: result.insertId } });
}));

// 闲置广场列表（筛选 + 排序）
router.get('/', asyncHandler(async (req, res) => {
  const { category, keyword, page = 1, size = 10, sort = 'default', condition } = req.query;
  let where = 'i.status = 0';
  const params = [];
  if (category && category !== '全部') {
    where += ' AND i.category = ?';
    params.push(category);
  }
  if (condition && Number(condition) > 0) {
    where += ' AND i.condition_level = ?';
    params.push(Number(condition));
  }
  if (keyword) {
    where += ' AND (i.title LIKE ? OR i.description LIKE ?)';
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  const offset = (Number(page) - 1) * Number(size);

  // sort: default 综合 / latest 最新 / price_asc / price_desc
  let orderBy = 'i.views DESC, i.created_at DESC';
  if (sort === 'latest') orderBy = 'i.created_at DESC';
  else if (sort === 'price_asc') orderBy = 'i.price ASC, i.created_at DESC';
  else if (sort === 'price_desc') orderBy = 'i.price DESC, i.created_at DESC';

  const rows = await query(
    `SELECT i.id, i.user_id, i.title, i.description, i.price, i.original_price, i.category,
            i.condition_level, i.condition_custom, i.images, i.views, i.created_at,
            u.nickname AS seller_name, u.avatar AS seller_avatar, u.school AS seller_school,
            (SELECT COUNT(*) FROM item_favorites f WHERE f.item_id = i.id) AS favorite_count
     FROM items i LEFT JOIN users u ON i.user_id = u.id
     WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, Number(size), offset]
  );
  res.json({ code: 0, data: rows });
}));

// 我发布的
router.get('/mine', auth, asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM items WHERE user_id = ? ORDER BY created_at DESC', [req.userId]);
  res.json({ code: 0, data: rows });
}));

// 我收藏的
router.get('/favorites', auth, asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT i.*, u.nickname AS seller_name
     FROM item_favorites f
     LEFT JOIN items i ON f.item_id = i.id
     LEFT JOIN users u ON i.user_id = u.id
     WHERE f.user_id = ? ORDER BY f.created_at DESC`,
    [req.userId]
  );
  res.json({ code: 0, data: rows });
}));

// 商品详情
router.get('/:id', asyncHandler(async (req, res) => {
  const item = (await query(
    `SELECT i.*, u.nickname AS seller_name, u.avatar AS seller_avatar, u.school AS seller_school,
            (SELECT COUNT(*) FROM item_favorites f WHERE f.item_id = i.id) AS favorite_count
     FROM items i LEFT JOIN users u ON i.user_id = u.id WHERE i.id = ?`,
    [req.params.id]
  ))[0];
  if (!item) return res.status(404).json({ code: 404, message: '物品不存在' });
  await query('UPDATE items SET views = views + 1 WHERE id = ?', [req.params.id]);
  // 成色展示：自定义优先，否则取固定成色
  const conditionText = Number(item.condition_level) === 0 ? item.condition_custom : (CONDITIONS[item.condition_level] || '');
  res.json({ code: 0, data: { ...item, condition_text: conditionText } });
}));

// 收藏 / 取消收藏
router.post('/:id/favorite', auth, asyncHandler(async (req, res) => {
  const exist = await query('SELECT id FROM item_favorites WHERE user_id = ? AND item_id = ?', [req.userId, req.params.id]);
  if (exist[0]) {
    await query('DELETE FROM item_favorites WHERE user_id = ? AND item_id = ?', [req.userId, req.params.id]);
    res.json({ code: 0, data: { favorited: false }, message: '已取消收藏' });
  } else {
    await query('INSERT INTO item_favorites (user_id, item_id) VALUES (?,?)', [req.userId, req.params.id]);
    res.json({ code: 0, data: { favorited: true }, message: '收藏成功' });
  }
}));

// 标记已售出（卖家）
router.post('/:id/sold', auth, asyncHandler(async (req, res) => {
  const item = (await query('SELECT * FROM items WHERE id = ?', [req.params.id]))[0];
  if (!item) return res.status(404).json({ code: 404, message: '物品不存在' });
  if (item.user_id !== req.userId) return res.status(403).json({ code: 403, message: '只有卖家可以操作' });
  await query('UPDATE items SET status = 1 WHERE id = ?', [req.params.id]);
  res.json({ code: 0, message: '已标记为售出' });
}));

module.exports = router;
