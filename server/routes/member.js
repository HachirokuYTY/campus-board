const router = require('express').Router();
const { query } = require('../utils/db');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

// 会员信息：等级、成长值、升级进度
router.get('/', auth, asyncHandler(async (req, res) => {
  const user = (await query('SELECT growth, member_level, department FROM users WHERE id = ?', [req.userId]))[0];
  const growth = Number(user.growth);

  let levelName = '普通会员';
  let nextGrowth = 100;
  let progress = 0;
  if (growth < 100) {
    levelName = '普通会员';
    nextGrowth = 100;
    progress = Math.round((growth / 100) * 100);
  } else if (growth < 500) {
    levelName = '银牌会员';
    nextGrowth = 500;
    progress = Math.round(((growth - 100) / 400) * 100);
  } else {
    levelName = '金牌会员';
    nextGrowth = growth;
    progress = 100;
  }

  const badgeCount = Number((await query('SELECT COUNT(*) c FROM user_badges WHERE user_id = ?', [req.userId]))[0].c);
  const storyCount = Number((await query('SELECT COUNT(*) c FROM stories WHERE user_id = ?', [req.userId]))[0].c);

  res.json({
    code: 0,
    data: {
      growth,
      member_level: Number(user.member_level),
      levelName,
      nextGrowth,
      progress,
      department: user.department || '',
      badge_count: badgeCount,
      story_count: storyCount,
    },
  });
}));

module.exports = router;
