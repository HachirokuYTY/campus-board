const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');

// 用户档案总览（凭用户 id 查询该用户的所有信息）
router.get('/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const user = (await query(
    'SELECT id, nickname, avatar, school, department, verified, rating, growth, member_level, created_at FROM users WHERE id = ?',
    [id]
  ))[0];
  if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });

  // 各项统计
  const publishedTasks = Number((await query('SELECT COUNT(*) c FROM tasks WHERE publisher_id = ?', [id]))[0].c);
  const receivedTasks = Number((await query('SELECT COUNT(*) c FROM tasks WHERE receiver_id = ?', [id]))[0].c);
  const completedTasks = Number((await query('SELECT COUNT(*) c FROM tasks WHERE receiver_id = ? AND status = 4', [id]))[0].c);
  const publishedItems = Number((await query('SELECT COUNT(*) c FROM items WHERE user_id = ?', [id]))[0].c);
  const publishedStories = Number((await query('SELECT COUNT(*) c FROM stories WHERE user_id = ?', [id]))[0].c);
  const badgeCount = Number((await query('SELECT COUNT(*) c FROM user_badges WHERE user_id = ?', [id]))[0].c);
  const activityPoints = Number((await query('SELECT IFNULL(SUM(points), 0) s FROM activity_logs WHERE user_id = ?', [id]))[0].s);

  // 勋章
  const badges = await query(
    'SELECT b.name, b.icon, b.description FROM user_badges ub LEFT JOIN badges b ON ub.badge_id = b.id WHERE ub.user_id = ? ORDER BY ub.earned_at DESC',
    [id]
  );
  // 收到的评价
  const reviews = await query(
    'SELECT r.rating, r.content, r.created_at, u.nickname AS reviewer_name FROM reviews r LEFT JOIN users u ON r.reviewer_id = u.id WHERE r.reviewee_id = ? ORDER BY r.created_at DESC LIMIT 20',
    [id]
  );
  // 发布的任务
  const tasks = await query('SELECT id, title, budget, status, created_at FROM tasks WHERE publisher_id = ? AND review_status = 1 AND status <> 5 ORDER BY created_at DESC LIMIT 10', [id]);
  // 发布的闲置
  const items = await query('SELECT id, title, price, status, images, created_at FROM items WHERE user_id = ? AND status <> 2 ORDER BY created_at DESC LIMIT 10', [id]);
  // 发布的故事
  const stories = await query('SELECT id, title, likes, created_at FROM stories WHERE user_id = ? ORDER BY created_at DESC LIMIT 10', [id]);

  res.json({
    code: 0,
    data: {
      user,
      stats: { publishedTasks, receivedTasks, completedTasks, publishedItems, publishedStories, badgeCount, activityPoints },
      badges,
      reviews,
      tasks,
      items,
      stories,
    },
  });
}));

module.exports = router;
