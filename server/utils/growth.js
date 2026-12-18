const { query } = require('./db');

// 记录成长值并更新会员等级（成长值同时作为院系活力值的来源）
async function addGrowth(userId, action, points) {
  await query('UPDATE users SET growth = growth + ? WHERE id = ?', [points, userId]);
  // 会员等级：0-99普通 100-499银牌 500+金牌
  await query(
    'UPDATE users SET member_level = CASE WHEN growth >= 500 THEN 2 WHEN growth >= 100 THEN 1 ELSE 0 END WHERE id = ?',
    [userId]
  );
  const user = (await query('SELECT department FROM users WHERE id = ?', [userId]))[0];
  await query('INSERT INTO activity_logs (user_id, department, action, points) VALUES (?,?,?,?)', [
    userId,
    user ? user.department : '',
    action,
    points,
  ]);
}

// 检查并自动解锁勋章
async function checkBadges(userId) {
  const published = Number((await query('SELECT COUNT(*) c FROM tasks WHERE publisher_id = ?', [userId]))[0].c);
  const completed = Number((await query('SELECT COUNT(*) c FROM tasks WHERE receiver_id = ? AND status = 4', [userId]))[0].c);
  const stories = Number((await query('SELECT COUNT(*) c FROM stories WHERE user_id = ?', [userId]))[0].c);
  const goodReviews = Number((await query('SELECT COUNT(*) c FROM reviews WHERE reviewee_id = ? AND rating >= 4', [userId]))[0].c);

  const badges = await query('SELECT * FROM badges');
  for (const b of badges) {
    let value = 0;
    if (b.condition_type === 'publish_task') value = published;
    else if (b.condition_type === 'complete_task') value = completed;
    else if (b.condition_type === 'publish_story') value = stories;
    else if (b.condition_type === 'good_review') value = goodReviews;
    if (value >= Number(b.condition_value)) {
      await query('INSERT IGNORE INTO user_badges (user_id, badge_id) VALUES (?,?)', [userId, b.id]);
    }
  }
}

module.exports = { addGrowth, checkBadges };
