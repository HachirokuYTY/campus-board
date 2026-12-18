const router = require('express').Router();
const { query } = require('../utils/db');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// 勋章列表（含我是否已获得）
router.get('/', auth, asyncHandler(async (req, res) => {
  const badges = await query(
    `SELECT b.id, b.name, b.icon, b.description, b.condition_type, b.condition_value,
            CASE WHEN ub.id IS NULL THEN 0 ELSE 1 END AS earned, ub.earned_at
     FROM badges b
     LEFT JOIN user_badges ub ON ub.badge_id = b.id AND ub.user_id = ?
     ORDER BY b.id`,
    [req.userId]
  );
  res.json({ code: 0, data: badges });
}));

module.exports = router;
