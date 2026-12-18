const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');

// 院系活力榜
router.get('/', asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT department, SUM(points) AS total, COUNT(DISTINCT user_id) AS members
     FROM activity_logs WHERE department != ''
     GROUP BY department ORDER BY total DESC LIMIT 50`
  );
  res.json({ code: 0, data: rows });
}));

module.exports = router;
