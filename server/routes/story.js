const router = require('express').Router();
const { query } = require('../utils/db');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { addGrowth, checkBadges } = require('../utils/growth');

// 故事列表
router.get('/', asyncHandler(async (req, res) => {
  const { page = 1, size = 10 } = req.query;
  const offset = (Number(page) - 1) * Number(size);
  const rows = await query(
    `SELECT s.id, s.user_id, s.title, s.content, s.images, s.likes, s.views, s.created_at,
            u.nickname AS author_name, u.avatar AS author_avatar,
            (SELECT COUNT(*) FROM story_comments sc WHERE sc.story_id = s.id) AS comment_count
     FROM stories s LEFT JOIN users u ON s.user_id = u.id
     ORDER BY s.created_at DESC LIMIT ? OFFSET ?`,
    [Number(size), offset]
  );
  res.json({ code: 0, data: rows });
}));

// 发布故事
router.post('/', auth, asyncHandler(async (req, res) => {
  const { title, content, images = '' } = req.body;
  if (!title || !title.trim() || !content || !content.trim()) {
    return res.status(400).json({ code: 400, message: '请填写标题和内容' });
  }
  await query('INSERT INTO stories (user_id, title, content, images) VALUES (?,?,?,?)', [
    req.userId, title.trim(), content.trim(), images,
  ]);
  await addGrowth(req.userId, 'publish_story', 5);
  await checkBadges(req.userId);
  res.json({ code: 0, message: '发布成功' });
}));

// 故事详情（含评论）
router.get('/:id', asyncHandler(async (req, res) => {
  const story = (await query(
    `SELECT s.*, u.nickname AS author_name, u.avatar AS author_avatar
     FROM stories s LEFT JOIN users u ON s.user_id = u.id WHERE s.id = ?`,
    [req.params.id]
  ))[0];
  if (!story) return res.status(404).json({ code: 404, message: '故事不存在' });
  const comments = await query(
    `SELECT sc.id, sc.story_id, sc.user_id, sc.content, sc.created_at,
            u.nickname AS author_name, u.avatar AS author_avatar
     FROM story_comments sc LEFT JOIN users u ON sc.user_id = u.id
     WHERE sc.story_id = ? ORDER BY sc.created_at ASC`,
    [req.params.id]
  );
  await query('UPDATE stories SET views = views + 1 WHERE id = ?', [req.params.id]);
  res.json({ code: 0, data: { ...story, comments } });
}));

// 点赞
router.post('/:id/like', auth, asyncHandler(async (req, res) => {
  await query('UPDATE stories SET likes = likes + 1 WHERE id = ?', [req.params.id]);
  res.json({ code: 0, message: '点赞成功' });
}));

// 评论
router.post('/:id/comment', auth, asyncHandler(async (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ code: 400, message: '评论不能为空' });
  await query('INSERT INTO story_comments (story_id, user_id, content) VALUES (?,?,?)', [
    req.params.id, req.userId, content.trim(),
  ]);
  res.json({ code: 0, message: '评论成功' });
}));

module.exports = router;
