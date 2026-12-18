const router = require('express').Router();
const { query } = require('../utils/db');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// 咨询会话列表（仅发布者：有哪些潜在接单者私聊过我）
router.get('/:taskId/sessions', auth, asyncHandler(async (req, res) => {
  const task = (await query('SELECT * FROM tasks WHERE id = ?', [req.params.taskId]))[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  if (task.publisher_id !== req.userId) return res.status(403).json({ code: 403, message: '无权查看' });

  const rows = await query(
    `SELECT c.from_user, u.nickname, u.avatar, MAX(c.created_at) AS last_time,
            (SELECT content FROM chat WHERE task_id = c.task_id AND from_user = c.from_user AND to_user = c.to_user ORDER BY id DESC LIMIT 1) AS last_content
     FROM chat c LEFT JOIN users u ON c.from_user = u.id
     WHERE c.task_id = ? AND c.to_user = ? AND c.from_user != 0
     GROUP BY c.from_user, u.nickname, u.avatar
     ORDER BY last_time DESC`,
    [task.id, req.userId]
  );
  res.json({ code: 0, data: rows });
}));

// 获取消息：?peerId=xxx 点对点；无 peerId 返回留言(to_user=0) + 我参与的私聊
router.get('/:taskId', auth, asyncHandler(async (req, res) => {
  const task = (await query('SELECT * FROM tasks WHERE id = ?', [req.params.taskId]))[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  const me = req.userId;
  const isPublisher = task.publisher_id === me;
  const isReceiver = task.receiver_id === me;
  // 已接单后只有双方可看
  if (!isPublisher && !isReceiver && task.receiver_id) {
    return res.status(403).json({ code: 403, message: '任务已被接单，无法查看' });
  }

  const peerId = req.query.peerId;
  let rows;
  if (peerId) {
    // 点对点私聊
    rows = await query(
      'SELECT * FROM chat WHERE task_id = ? AND ((from_user = ? AND to_user = ?) OR (from_user = ? AND to_user = ?)) ORDER BY created_at ASC, id ASC',
      [task.id, me, Number(peerId), Number(peerId), me]
    );
  } else {
    // 留言(to_user=0) + 我参与的私聊
    rows = await query(
      'SELECT * FROM chat WHERE task_id = ? AND (to_user = 0 OR from_user = ? OR to_user = ?) ORDER BY created_at ASC, id ASC',
      [task.id, me, me]
    );
  }
  res.json({ code: 0, data: rows });
}));

// 发送消息
router.post('/:taskId', auth, asyncHandler(async (req, res) => {
  const { content, peerId } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ code: 400, message: '消息不能为空' });
  const task = (await query('SELECT * FROM tasks WHERE id = ?', [req.params.taskId]))[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });

  const me = req.userId;
  const isPublisher = task.publisher_id === me;
  const isReceiver = task.receiver_id === me;

  let toUserId;
  if (isPublisher) {
    if (task.receiver_id) {
      toUserId = task.receiver_id;          // 已接单：私聊接单者
    } else if (peerId) {
      toUserId = Number(peerId);            // 未接单：回复某个潜在接单者
    } else {
      toUserId = 0;                         // 未接单：公开留言
    }
  } else if (isReceiver) {
    toUserId = task.publisher_id;           // 接单者：私聊发布者
  } else if (!task.receiver_id) {
    // 潜在接单者：私聊发布者，受「一句话」限制
    toUserId = task.publisher_id;
    const sent = await query('SELECT COUNT(*) AS c FROM chat WHERE task_id = ? AND from_user = ? AND to_user = ?', [task.id, me, task.publisher_id]);
    const replied = await query('SELECT COUNT(*) AS c FROM chat WHERE task_id = ? AND from_user = ? AND to_user = ?', [task.id, task.publisher_id, me]);
    if (Number(sent[0].c) > 0 && Number(replied[0].c) === 0) {
      return res.status(400).json({ code: 400, message: '已发送咨询，请等待发布者回复后再继续沟通' });
    }
  } else {
    return res.status(403).json({ code: 403, message: '任务已被接单，无法私聊' });
  }

  if (toUserId === me) return res.status(400).json({ code: 400, message: '不能发给自己' });

  await query('INSERT INTO chat (task_id, from_user, to_user, content) VALUES (?,?,?,?)', [task.id, me, toUserId, content.trim()]);
  res.json({ code: 0, message: '发送成功' });
}));

// ===== 闲置物品咨询聊天 =====
// 获取物品咨询记录
router.get('/item/:itemId', auth, asyncHandler(async (req, res) => {
  const item = (await query('SELECT * FROM items WHERE id = ?', [req.params.itemId]))[0];
  if (!item) return res.status(404).json({ code: 404, message: '物品不存在' });
  const me = req.userId;
  let rows;
  if (item.user_id === me) {
    // 卖家看该物品的所有咨询
    rows = await query('SELECT * FROM chat WHERE item_id = ? ORDER BY created_at ASC, id ASC', [item.id]);
  } else {
    // 买家看自己与卖家的对话
    rows = await query('SELECT * FROM chat WHERE item_id = ? AND (from_user = ? OR to_user = ?) ORDER BY created_at ASC, id ASC', [item.id, me, me]);
  }
  res.json({ code: 0, data: rows });
}));

// 发送物品咨询
router.post('/item/:itemId', auth, asyncHandler(async (req, res) => {
  const { content, peerId } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ code: 400, message: '消息不能为空' });
  const item = (await query('SELECT * FROM items WHERE id = ?', [req.params.itemId]))[0];
  if (!item) return res.status(404).json({ code: 404, message: '物品不存在' });
  const me = req.userId;
  let toUserId;
  if (item.user_id === me) {
    // 卖家回复买家
    if (!peerId) return res.status(400).json({ code: 400, message: '请指定回复对象' });
    toUserId = Number(peerId);
  } else {
    // 买家咨询卖家
    toUserId = item.user_id;
  }
  await query('INSERT INTO chat (item_id, from_user, to_user, content) VALUES (?,?,?,?)', [item.id, me, toUserId, content.trim()]);
  res.json({ code: 0, message: '发送成功' });
}));

module.exports = router;
