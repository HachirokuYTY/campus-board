const router = require('express').Router();
const { pool, query, transaction } = require('../utils/db');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const jwt = require('jsonwebtoken');
const { addGrowth, checkBadges } = require('../utils/growth');
const { changeBalance, TYPES } = require('../utils/balance');

// 任务状态：0待接单 1已接单 2进行中 3待验收 4已完成 5已取消
const S = { PENDING: 0, ACCEPTED: 1, IN_PROGRESS: 2, DELIVERING: 3, COMPLETED: 4, CANCELLED: 5 };

// 地球半径（km），用于按经纬度估算交接点距离
const EARTH_RADIUS_KM = 6371;

/**
 * 生成 distance_km 计算列。
 * 请求未带用户坐标时返回 NULL，前端回落展示「校内」。
 */
function distanceSelect(lat, lng) {
  if (lat === undefined || lng === undefined || lat === '' || lng === '' || lat === null || lng === null) {
    return { sql: 'NULL AS distance_km', params: [] };
  }
  const userLat = Number(lat);
  const userLng = Number(lng);
  if (Number.isNaN(userLat) || Number.isNaN(userLng)) {
    return { sql: 'NULL AS distance_km', params: [] };
  }
  return {
    sql: `CASE WHEN t.lat IS NULL OR t.lng IS NULL THEN NULL ELSE ROUND(${EARTH_RADIUS_KM} * ACOS(LEAST(1, GREATEST(-1,
            COS(RADIANS(?)) * COS(RADIANS(t.lat)) * COS(RADIANS(t.lng) - RADIANS(?))
            + SIN(RADIANS(?)) * SIN(RADIANS(t.lat))
          ))), 2) END AS distance_km`,
    params: [userLat, userLng, userLat],
  };
}

// 发布任务（冻结委托积分）
router.post('/', auth, asyncHandler(async (req, res) => {
  const {
    title, description, budget, tags = '', location = '',
    deadline = null, is_urgent = 0, lng = null, lat = null,
  } = req.body;
  const amount = Number(budget);
  if (typeof title !== 'string' || !title.trim() || title.length > 128 ||
      typeof description !== 'string' || !description.trim() || description.length > 5000 ||
      !Number.isInteger(amount) || amount < 1 || amount > 100) {
    return res.status(400).json({ code: 400, message: '请填写标题、描述和 1 至 100 的整数积分' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // 行锁校验余额
    const [users] = await conn.query('SELECT balance FROM users WHERE id = ? FOR UPDATE', [req.userId]);
    if (!users[0] || Number(users[0].balance) < amount) {
      await conn.rollback();
      return res.status(400).json({ code: 400, message: '互助积分不足' });
    }
    // 创建任务（deadline 缺省为 24 小时后）
    const [result] = await conn.query(
      `INSERT INTO tasks (publisher_id, title, description, budget, tags, location, status, deadline, is_urgent, lng, lat)
       VALUES (?,?,?,?,?,?,?, COALESCE(?, DATE_ADD(NOW(), INTERVAL 1 DAY)), ?, ?, ?)`,
      [
        req.userId, title, description, amount, tags, location, S.PENDING,
        deadline || null,
        Number(is_urgent) === 1 ? 1 : 0,
        lng === '' || lng === null ? null : Number(lng),
        lat === '' || lat === null ? null : Number(lat),
      ]
    );
    const taskId = result.insertId;
    // 创建托管订单
    const orderNo = 'T' + Date.now() + taskId;
    await conn.query(
      'INSERT INTO orders (order_no, task_id, publisher_id, receiver_id, amount, status, paid_at) VALUES (?,?,?,0,?,?,NOW())',
      [orderNo, taskId, req.userId, amount, 0]
    );
    // 冻结积分（更新余额并记录流水）
    await changeBalance(conn, req.userId, -amount, TYPES.FREEZE, {
      refType: 'task',
      refId: taskId,
      remark: '发布委托冻结积分',
    });
    await conn.commit();
    await addGrowth(req.userId, 'publish_task', 10);
    await checkBadges(req.userId);
    res.json({ code: 0, data: { taskId, orderNo } });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

// 任务列表（广场，默认排除已取消）
router.get('/', asyncHandler(async (req, res) => {
  const { status, keyword, tag, page = 1, size = 10, sort = 'latest', lat, lng } = req.query;
  let where = 't.status != ? AND t.review_status = 1';
  const params = [S.CANCELLED];
  if (status !== undefined && status !== '' && status !== 'all') {
    where += ' AND t.status = ?';
    params.push(Number(status));
  }
  if (keyword) {
    where += ' AND (t.title LIKE ? OR t.description LIKE ?)';
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  if (tag) {
    where += ' AND t.tags LIKE ?';
    params.push(`%${tag}%`);
  }
  const pageSize = Math.min(50, Math.max(1, Math.floor(Number(size) || 10)));
  const offset = (Math.min(10000, Math.max(1, Math.floor(Number(page) || 1))) - 1) * pageSize;
  const dist = distanceSelect(lat, lng);

  let orderBy = 't.created_at DESC';
  if (sort === 'budget') orderBy = 't.budget DESC, t.created_at DESC';
  else if (sort === 'urgent') orderBy = 't.is_urgent DESC, t.created_at DESC';
  else if (sort === 'distance') orderBy = 'distance_km IS NULL, distance_km ASC';

  const rows = await query(
    `SELECT t.*, u.nickname AS publisher_name, u.avatar AS publisher_avatar,
            ru.nickname AS receiver_name, ru.avatar AS receiver_avatar,
            ${dist.sql}
     FROM tasks t
     LEFT JOIN users u ON t.publisher_id = u.id
     LEFT JOIN users ru ON t.receiver_id = ru.id
     WHERE ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...dist.params, ...params, pageSize, offset]
  );
  res.json({ code: 0, data: rows });
}));

// 我发布的 / 我接单的（注意：必须定义在 /:id 之前）
router.get('/mine/published', auth, asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT t.*, u.nickname AS publisher_name, u.avatar AS publisher_avatar,
            ru.nickname AS receiver_name, ru.avatar AS receiver_avatar
     FROM tasks t
     LEFT JOIN users u ON t.publisher_id = u.id
     LEFT JOIN users ru ON t.receiver_id = ru.id
     WHERE t.publisher_id = ? ORDER BY t.created_at DESC`,
    [req.userId]
  );
  res.json({ code: 0, data: rows });
}));
router.get('/mine/received', auth, asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT t.*, u.nickname AS publisher_name, u.avatar AS publisher_avatar,
            ru.nickname AS receiver_name, ru.avatar AS receiver_avatar
     FROM tasks t
     LEFT JOIN users u ON t.publisher_id = u.id
     LEFT JOIN users ru ON t.receiver_id = ru.id
     WHERE t.receiver_id = ? ORDER BY t.created_at DESC`,
    [req.userId]
  );
  res.json({ code: 0, data: rows });
}));

// 任务详情（含双方信息 + 评价）
router.get('/:id', asyncHandler(async (req, res) => {
  const dist = distanceSelect(req.query.lat, req.query.lng);
  const rows = await query(
    `SELECT t.*,
            pu.nickname AS publisher_name, pu.avatar AS publisher_avatar, pu.school AS publisher_school,
            ru.nickname AS receiver_name, ru.avatar AS receiver_avatar, ru.school AS receiver_school,
            ${dist.sql}
     FROM tasks t
     LEFT JOIN users pu ON t.publisher_id = pu.id
     LEFT JOIN users ru ON t.receiver_id = ru.id
     WHERE t.id = ?`,
    [...dist.params, req.params.id]
  );
  const task = rows[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  if (task.review_status !== 1 || task.status === S.CANCELLED) {
    const header = req.get('Authorization') || '';
    let participant = false;
    if (header.startsWith('Bearer ')) {
      try {
        const claims = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] });
        participant = claims.kind === 'user' && [task.publisher_id, task.receiver_id].includes(claims.uid);
      } catch {}
    }
    if (!participant) return res.status(404).json({ code: 404, message: '任务不存在' });
  }
  const reviews = await query(
    'SELECT r.*, u.nickname AS reviewer_name FROM reviews r LEFT JOIN users u ON r.reviewer_id = u.id WHERE r.task_id = ? ORDER BY r.created_at ASC',
    [req.params.id]
  );
  res.json({ code: 0, data: { ...rows[0], reviews } });
}));

// 接单，任务和订单在同一事务内更新。
router.post('/:id/accept', auth, asyncHandler(async (req, res) => {
  const error = await transaction(async conn => {
    const [[task]] = await conn.query('SELECT * FROM tasks WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!task) return [404, '任务不存在'];
    if (task.publisher_id === req.userId) return [400, '不能接自己发布的任务'];
    if (task.status !== S.PENDING || task.review_status !== 1) return [409, '任务当前不可接单'];

    const [orders] = await conn.query('SELECT id FROM orders WHERE task_id = ? AND status = 0 FOR UPDATE', [task.id]);
    if (orders.length !== 1) return [409, '任务积分订单状态异常'];
    await conn.query('UPDATE tasks SET receiver_id = ?, status = ? WHERE id = ?', [req.userId, S.ACCEPTED, task.id]);
    await conn.query('UPDATE orders SET receiver_id = ? WHERE id = ?', [req.userId, orders[0].id]);
  });
  if (error) return res.status(error[0]).json({ code: error[0], message: error[1] });
  res.json({ code: 0, message: '接单成功' });
}));

// 开始任务（已接单 -> 进行中）
router.post('/:id/start', auth, asyncHandler(async (req, res) => {
  const task = (await query('SELECT * FROM tasks WHERE id = ?', [req.params.id]))[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  if (task.receiver_id !== req.userId) return res.status(403).json({ code: 403, message: '只有接单者可以开始任务' });
  if (task.status !== S.ACCEPTED) return res.status(400).json({ code: 400, message: '当前状态不可开始' });
  const updated = await query('UPDATE tasks SET status = ? WHERE id = ? AND status = ?', [S.IN_PROGRESS, task.id, S.ACCEPTED]);
  if (!updated.affectedRows) return res.status(409).json({ code: 409, message: '任务状态已变化，请刷新' });
  res.json({ code: 0, message: '任务已开始' });
}));

// 提交完成（进行中 -> 待验收）
router.post('/:id/finish', auth, asyncHandler(async (req, res) => {
  const task = (await query('SELECT * FROM tasks WHERE id = ?', [req.params.id]))[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  if (task.receiver_id !== req.userId) return res.status(403).json({ code: 403, message: '只有接单者可以提交完成' });
  if (task.status !== S.IN_PROGRESS) return res.status(400).json({ code: 400, message: '当前状态不可提交' });
  const updated = await query('UPDATE tasks SET status = ? WHERE id = ? AND status = ?', [S.DELIVERING, task.id, S.IN_PROGRESS]);
  if (!updated.affectedRows) return res.status(409).json({ code: 409, message: '任务状态已变化，请刷新' });
  res.json({ code: 0, message: '已提交完成，等待验收' });
}));

// 验收和取消使用同一锁顺序，积分订单只允许从冻结状态转换一次。
async function closeTask(req, res, confirm) {
  const result = await transaction(async conn => {
    const [[task]] = await conn.query('SELECT * FROM tasks WHERE id = ? FOR UPDATE', [req.params.id]);
    if (!task) return { status: 404, message: '任务不存在' };
    if (task.publisher_id !== req.userId) return { status: 403, message: '只有发布者可以操作' };
    if (task.status !== (confirm ? S.DELIVERING : S.PENDING)) return { status: 409, message: '任务状态已变化，请刷新' };

    const [orders] = await conn.query('SELECT * FROM orders WHERE task_id = ? AND status = 0 FOR UPDATE', [task.id]);
    const [order] = orders;
    if (orders.length !== 1 || (confirm && (!task.receiver_id || order.receiver_id !== task.receiver_id))) {
      return { status: 409, message: '任务积分订单状态异常' };
    }

    await conn.query('UPDATE orders SET status = ?, settled_at = NOW() WHERE id = ?', [confirm ? 1 : 2, order.id]);
    if (confirm) {
      await conn.query('UPDATE tasks SET status = ?, finished_at = NOW() WHERE id = ?', [S.COMPLETED, task.id]);
    } else {
      await conn.query('UPDATE tasks SET status = ? WHERE id = ?', [S.CANCELLED, task.id]);
    }

    await changeBalance(conn, confirm ? task.receiver_id : task.publisher_id, order.amount,
      confirm ? TYPES.SETTLE : TYPES.REFUND, {
        refType: 'task',
        refId: task.id,
        remark: confirm ? '任务验收结算' : '任务取消退回积分',
      });
    return { status: 200, receiverId: task.receiver_id };
  });
  if (result.status !== 200) return res.status(result.status).json({ code: result.status, message: result.message });
  if (confirm) {
    try {
      await addGrowth(result.receiverId, 'complete_task', 20);
      await checkBadges(result.receiverId);
    } catch (error) {
      console.error('Completion rewards failed', error.code || error.name);
    }
  }
  res.json({ code: 0, message: confirm ? '验收成功，积分已结算' : '已取消并退回积分' });
}

router.post('/:id/confirm', auth, asyncHandler((req, res) => closeTask(req, res, true)));
router.post('/:id/cancel', auth, asyncHandler((req, res) => closeTask(req, res, false)));

// 评价（任务完成后双方互评）
router.post('/:id/review', auth, asyncHandler(async (req, res) => {
  const { rating, content = '' } = req.body || {};
  const stars = Number(rating);
  if ((typeof rating !== 'number' && typeof rating !== 'string') || !Number.isInteger(stars) ||
      stars < 1 || stars > 5 || typeof content !== 'string' || content.length > 500) {
    return res.status(400).json({ code: 400, message: '评分必须为 1 至 5 星，评价最多 500 字' });
  }
  const task = (await query('SELECT * FROM tasks WHERE id = ?', [req.params.id]))[0];
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  if (task.status !== S.COMPLETED) return res.status(400).json({ code: 400, message: '任务完成后才能评价' });

  const isPublisher = task.publisher_id === req.userId;
  const isReceiver = task.receiver_id === req.userId;
  if (!isPublisher && !isReceiver) return res.status(403).json({ code: 403, message: '只有参与者可以评价' });

  const revieweeId = isPublisher ? task.receiver_id : task.publisher_id;
  try {
    await transaction(async conn => {
      const [[user]] = await conn.query('SELECT id FROM users WHERE id = ? FOR UPDATE', [revieweeId]);
      if (!user) return;
      await conn.query(
        'INSERT INTO reviews (task_id, reviewer_id, reviewee_id, rating, content) VALUES (?,?,?,?,?)',
        [task.id, req.userId, revieweeId, stars, content]
      );
      const [[{ average }]] = await conn.query('SELECT AVG(rating) AS average FROM reviews WHERE reviewee_id = ?', [revieweeId]);
      await conn.query('UPDATE users SET rating = ? WHERE id = ?', [average, revieweeId]);
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ code: 409, message: '已评价过' });
    throw error;
  }
  await checkBadges(revieweeId);
  res.json({ code: 0, message: '评价成功' });
}));

module.exports = router;
