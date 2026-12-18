// 数据看板：六指标 + 趋势 + 分类占比 + 活跃热力 + 校区分布 + 动态流 + 待办
const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');

router.use(adminAuth);

const RANGE_SQL = {
  today: { start: 'CURDATE()', prevStart: 'DATE_SUB(CURDATE(), INTERVAL 1 DAY)', days: 1 },
  '7d': { start: 'DATE_SUB(CURDATE(), INTERVAL 6 DAY)', prevStart: 'DATE_SUB(CURDATE(), INTERVAL 13 DAY)', days: 7 },
  '30d': { start: 'DATE_SUB(CURDATE(), INTERVAL 29 DAY)', prevStart: 'DATE_SUB(CURDATE(), INTERVAL 59 DAY)', days: 30 },
};

function rate(cur, prev) {
  const c = Number(cur) || 0;
  const p = Number(prev) || 0;
  if (!p) return c > 0 ? 100 : 0;
  return Number((((c - p) / p) * 100).toFixed(1));
}

/** 按天统计序列（返回最近 n 天，缺失补 0） */
async function dailySeries(table, dateCol, where, n, valueExpr = 'COUNT(*)') {
  const rows = await query(
    `SELECT DATE_FORMAT(${dateCol}, '%Y-%m-%d') AS d, ${valueExpr} AS v
     FROM ${table}
     WHERE ${dateCol} >= DATE_SUB(CURDATE(), INTERVAL ? DAY) ${where ? 'AND ' + where : ''}
     GROUP BY d ORDER BY d`,
    [n - 1]
  );
  const map = new Map(rows.map(r => [r.d, Number(r.v)]));
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    out.push(map.get(key) || 0);
  }
  return out;
}

// 六张指标卡
router.get('/overview', asyncHandler(async (req, res) => {
  const rangeKey = RANGE_SQL[req.query.range] ? req.query.range : '7d';
  const r = RANGE_SQL[rangeKey];

  const rows = await query(`SELECT
    (SELECT COUNT(*) FROM users WHERE created_at >= ${r.start}) AS newUsers,
    (SELECT COUNT(*) FROM users WHERE created_at >= ${r.prevStart} AND created_at < ${r.start}) AS prevUsers,
    (SELECT COUNT(*) FROM tasks WHERE review_status = 0 AND status <> 5) AS pendingTasks,
    (SELECT COUNT(*) FROM tasks WHERE status IN (1,2,3)) AS ongoingTasks,
    (SELECT COUNT(*) FROM tasks WHERE status = 4 AND finished_at >= ${r.start}) AS doneCount,
    (SELECT COUNT(*) FROM tasks WHERE status = 4 AND finished_at >= ${r.prevStart} AND finished_at < ${r.start}) AS prevDone,
    (SELECT COUNT(*) FROM tasks WHERE status IN (1,2,3) AND created_at < ${r.prevStart}) AS prevOngoing,
    (SELECT COALESCE(SUM(amount),0) FROM orders WHERE status = 0) AS escrow,
    (SELECT COALESCE(SUM(amount),0) FROM orders WHERE status = 0 AND paid_at < ${r.prevStart}) AS prevEscrow,
    (SELECT COUNT(*) FROM reports WHERE status = 0) AS pendingReports,
    (SELECT COUNT(*) FROM disputes WHERE status = 0) AS pendingDisputes,
    (SELECT COUNT(*) FROM verification_requests WHERE status = 0) AS pendingVerify
  `);
  const d = rows[0];

  const days = Math.min(7, Math.max(r.days, 2));
  const [sparkUsers, sparkPending, sparkOngoing, sparkDone, sparkEscrow, sparkReports] = await Promise.all([
    dailySeries('users', 'created_at', '', days),
    dailySeries('tasks', 'created_at', 'review_status = 0', days),
    dailySeries('tasks', 'created_at', 'status IN (1,2,3)', days),
    dailySeries('tasks', 'finished_at', 'status = 4', days),
    dailySeries('orders', 'paid_at', '', days, 'COALESCE(SUM(amount),0)'),
    dailySeries('reports', 'created_at', '', days),
  ]);

  // 考试周预警：代取 / 打印类任务近 7 天环比
  const catRows = await query(`SELECT
      SUM(CASE WHEN created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND (tags LIKE '%取快递%' OR tags LIKE '%打印%') THEN 1 ELSE 0 END) AS cur,
      SUM(CASE WHEN created_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY) AND created_at < DATE_SUB(CURDATE(), INTERVAL 6 DAY)
               AND (tags LIKE '%取快递%' OR tags LIKE '%打印%') THEN 1 ELSE 0 END) AS prev
    FROM tasks`);
  const catGrowth = rate(catRows[0].cur, catRows[0].prev);

  res.json({
    code: 0,
    data: {
      range: rangeKey,
      cards: [
        { key: 'newUsers', label: '新增用户', value: Number(d.newUsers), growth: rate(d.newUsers, d.prevUsers), spark: sparkUsers, unit: '人', path: '/user' },
        { key: 'pendingTasks', label: '待审核任务', value: Number(d.pendingTasks), growth: null, spark: sparkPending, unit: '单', path: '/task/review' },
        { key: 'ongoingTasks', label: '进行中任务', value: Number(d.ongoingTasks), growth: rate(d.ongoingTasks, d.prevOngoing), spark: sparkOngoing, unit: '单', path: '/task' },
        { key: 'doneCount', label: '完成单量', value: Number(d.doneCount), growth: rate(d.doneCount, d.prevDone), spark: sparkDone, unit: '单', path: '/task' },
        { key: 'escrow', label: '冻结积分', value: Number(d.escrow), growth: rate(d.escrow, d.prevEscrow), spark: sparkEscrow, unit: '积分', path: '/task' },
        { key: 'pendingReports', label: '待处理举报', value: Number(d.pendingReports), growth: null, spark: sparkReports, unit: '条', path: '/report' },
      ],
      warning: catGrowth > 50 && Number(catRows[0].cur) > 0
        ? {
            visible: true,
            text: `近 7 天「代取快递 / 打印讲义」类任务环比上涨 ${catGrowth}%，考试周高峰已到。`,
            suggestion: '建议临时增派审核人力，并将代取类任务的审核响应时长控制在 30 分钟内。',
          }
        : { visible: false },
      todos: {
        pendingTasks: Number(d.pendingTasks),
        pendingVerify: Number(d.pendingVerify),
        pendingDisputes: Number(d.pendingDisputes),
        pendingReports: Number(d.pendingReports),
        pendingWithdraw: 0,
      },
    },
  });
}));

// 发布 / 完成双折线
router.get('/trends', asyncHandler(async (req, res) => {
  const days = Math.min(90, Math.max(7, Number(req.query.days) || 30));
  const [published, completed] = await Promise.all([
    dailySeries('tasks', 'created_at', '', days),
    dailySeries('tasks', 'finished_at', 'status = 4', days),
  ]);
  const dates = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(`${d.getMonth() + 1}/${d.getDate()}`);
  }
  res.json({ code: 0, data: { dates, published, completed } });
}));

// 分类占比
router.get('/categories', asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT SUBSTRING_INDEX(tags, ',', 1) AS name, COUNT(*) AS value
     FROM tasks WHERE tags <> '' GROUP BY name ORDER BY value DESC LIMIT 8`
  );
  res.json({ code: 0, data: rows.map(r => ({ name: r.name || '其他', value: Number(r.value) })) });
}));

// 24 小时活跃热力（7×24）
router.get('/heatmap', asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT WEEKDAY(created_at) AS w, HOUR(created_at) AS h, COUNT(*) AS v
     FROM tasks
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
     GROUP BY w, h`
  );
  res.json({ code: 0, data: rows.map(r => [Number(r.h), Number(r.w), Number(r.v)]) });
}));

// 校区热度
router.get('/campus', asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT u.campus AS name, COUNT(t.id) AS value
     FROM users u LEFT JOIN tasks t ON t.publisher_id = u.id
     GROUP BY u.campus ORDER BY value DESC`
  );
  res.json({
    code: 0,
    data: rows.filter(r => r.name).map(r => ({ name: r.name, value: Number(r.value) })),
  });
}));

// 实时动态流
router.get('/activities', asyncHandler(async (req, res) => {
  const limit = Math.min(30, Math.max(5, Number(req.query.limit) || 12));
  const rows = await query(
    `SELECT * FROM (
       SELECT 'publish' AS type, t.id AS target_id, CONCAT('《', t.title, '》') AS text,
              CONCAT(u.nickname, ' 发布了委托') AS actor, t.created_at AS time
       FROM tasks t LEFT JOIN users u ON t.publisher_id = u.id
       UNION ALL
       SELECT 'accept', t.id, CONCAT('《', t.title, '》'), CONCAT(u.nickname, ' 接单了'), t.updated_at
       FROM tasks t LEFT JOIN users u ON t.receiver_id = u.id
       WHERE t.receiver_id IS NOT NULL
       UNION ALL
       SELECT 'dispute', d.id, CONCAT('纠纷 #', d.task_id), CONCAT('争议焦点：', d.focus), d.created_at
       FROM disputes d
       UNION ALL
       SELECT 'report', r.id, CONCAT('举报 #', r.target_id), CONCAT('举报类型：', r.type), r.created_at
       FROM reports r
     ) AS feed
     ORDER BY feed.time DESC
     LIMIT ?`,
    [limit]
  );
  res.json({ code: 0, data: rows });
}));

module.exports = router;
