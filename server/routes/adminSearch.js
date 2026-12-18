// 全局搜索：用户 / 任务 / 订单号 分组联想
const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');

router.use(adminAuth);

const TASK_STATUS_TEXT = {
  0: '待接单',
  1: '待接单',
  2: '进行中',
  3: '待验收',
  4: '已完成',
  5: '已取消',
  6: '纠纷中',
};

router.get('/search', asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.json({ code: 0, data: { keyword: '', groups: [] } });
  }

  const like = `%${q}%`;
  const numeric = Number(q);
  const idLike = Number.isInteger(numeric) && numeric > 0 ? numeric : 0;

  const [users, tasks, orders] = await Promise.all([
    query(
      `SELECT id, nickname, avatar, student_no, verified, campus, credit_score
       FROM users
       WHERE nickname LIKE ? OR real_name LIKE ? OR student_no LIKE ? OR id = ?
       ORDER BY (nickname = ?) DESC, id DESC
       LIMIT 5`,
      [like, like, like, idLike, q]
    ),
    query(
      `SELECT t.id, t.title, t.budget, t.status, t.tags, t.created_at, u.nickname AS publisher
       FROM tasks t LEFT JOIN users u ON t.publisher_id = u.id
       WHERE t.title LIKE ? OR t.id = ?
       ORDER BY t.created_at DESC
       LIMIT 5`,
      [like, idLike]
    ),
    query(
      `SELECT o.id, o.order_no, o.amount, o.status, o.task_id, t.title
       FROM orders o LEFT JOIN tasks t ON o.task_id = t.id
       WHERE o.order_no LIKE ?
       ORDER BY o.created_at DESC
       LIMIT 5`,
      [like]
    ),
  ]);

  const groups = [];
  if (users.length) {
    groups.push({
      key: 'user',
      label: '用户',
      items: users.map(u => ({
        id: u.id,
        title: u.nickname || `用户 #${u.id}`,
        desc: [u.student_no || '未填写学号', u.campus || '主校区', Number(u.verified) === 1 ? '已认证' : '未认证'].join(' · '),
        path: `/user?userId=${u.id}`,
      })),
    });
  }
  if (tasks.length) {
    groups.push({
      key: 'task',
      label: '任务',
      items: tasks.map(t => ({
        id: t.id,
        title: t.title,
        desc: [`#${t.id}`, TASK_STATUS_TEXT[Number(t.status)] || '未知状态', `¥${Number(t.budget).toFixed(2)}`].join(' · '),
        path: `/task?taskId=${t.id}`,
      })),
    });
  }
  if (orders.length) {
    groups.push({
      key: 'order',
      label: '订单号',
      items: orders.map(o => ({
        id: o.id,
        title: o.order_no,
        desc: [`${o.title || '任务已删除'}`, `¥${Number(o.amount).toFixed(2)}`, Number(o.status) === 0 ? '托管中' : Number(o.status) === 1 ? '已结算' : '已退款'].join(' · '),
        path: `/task?taskId=${o.task_id}`,
      })),
    });
  }

  res.json({ code: 0, data: { keyword: q, groups } });
}));

module.exports = router;
