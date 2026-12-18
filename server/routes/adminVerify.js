// 学生认证审核
const router = require('express').Router();
const { query } = require('../utils/db');
const asyncHandler = require('../utils/asyncHandler');
const adminAuth = require('../middleware/adminAuth');
const { logOperation } = require('../utils/oplog');

const requirePerm = adminAuth.requirePerm;
router.use(adminAuth);

// 待审队列
router.get('/queue', requirePerm('verify:view'), asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT v.id, v.user_id, v.real_name, v.student_no, v.school, v.campus, v.department,
            v.card_images, v.submitted_at,
            TIMESTAMPDIFF(MINUTE, v.submitted_at, NOW()) AS wait_minutes,
            u.nickname, u.avatar, u.verified
     FROM verification_requests v LEFT JOIN users u ON v.user_id = u.id
     WHERE v.status = 0
     ORDER BY v.submitted_at ASC
     LIMIT 100`
  );
  const list = rows.map(r => ({
    ...r,
    images: (r.card_images || '').split(',').filter(Boolean),
    overdue: Number(r.wait_minutes) > 24 * 60,
  }));
  res.json({ code: 0, data: { total: list.length, list } });
}));

// 单条详情
router.get('/:id', requirePerm('verify:view'), asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT v.*, u.nickname, u.avatar, u.verified, u.school AS user_school,
            u.department AS user_department, u.student_no AS user_student_no,
            TIMESTAMPDIFF(MINUTE, v.submitted_at, NOW()) AS wait_minutes
     FROM verification_requests v LEFT JOIN users u ON v.user_id = u.id
     WHERE v.id = ?`,
    [req.params.id]
  );
  const record = rows[0];
  if (!record) return res.status(404).json({ code: 404, message: '认证申请不存在' });

  res.json({
    code: 0,
    data: {
      ...record,
      images: (record.card_images || '').split(',').filter(Boolean),
      // 关键信息对照：申请填写 vs 账号当前信息
      compare: [
        { label: '姓名', apply: record.real_name, current: record.nickname, same: true },
        { label: '学号', apply: record.student_no, current: record.user_student_no, same: record.student_no === record.user_student_no },
        { label: '学校', apply: record.school, current: record.user_school, same: record.school === record.user_school },
        { label: '院系', apply: record.department, current: record.user_department, same: record.department === record.user_department },
      ],
    },
  });
}));

// 通过
router.post('/:id/approve', requirePerm('verify:review'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const rows = await query('SELECT * FROM verification_requests WHERE id = ?', [id]);
  const record = rows[0];
  if (!record) return res.status(404).json({ code: 404, message: '认证申请不存在' });
  if (Number(record.status) !== 0) return res.status(400).json({ code: 400, message: '该申请已处理' });

  await query(
    'UPDATE verification_requests SET status = 1, reviewer_id = ?, reviewed_at = NOW(), reason = ? WHERE id = ?',
    [req.admin.id, '', id]
  );
  await query(
    `UPDATE users SET verified = 1, real_name = ?, student_no = ?, school = ?, department = ?, campus = ?
     WHERE id = ?`,
    [record.real_name, record.student_no, record.school, record.department, record.campus, record.user_id]
  );
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [record.user_id, '学生认证已通过', '你的学生身份认证已通过，现在可以放心发布与接单啦，任务会展示「已认证」标识。', 'verify']
  );
  await logOperation({
    req, module: '认证审核', action: '通过认证', targetType: 'verification', targetId: id,
    after: { status: 1, user_id: record.user_id }, reason: '材料齐全，信息一致',
  });

  res.json({ code: 0, message: '认证已通过' });
}));

// 驳回
router.post('/:id/reject', requirePerm('verify:review'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const reason = String((req.body && req.body.reason) || '').trim();
  if (!reason) return res.status(400).json({ code: 400, message: '驳回必须填写原因' });

  const rows = await query('SELECT * FROM verification_requests WHERE id = ?', [id]);
  const record = rows[0];
  if (!record) return res.status(404).json({ code: 404, message: '认证申请不存在' });
  if (Number(record.status) !== 0) return res.status(400).json({ code: 400, message: '该申请已处理' });

  await query(
    'UPDATE verification_requests SET status = 2, reviewer_id = ?, reviewed_at = NOW(), reason = ? WHERE id = ?',
    [req.admin.id, reason, id]
  );
  await query(
    'INSERT INTO notifications (user_id, title, content, type) VALUES (?,?,?,?)',
    [record.user_id, '学生认证未通过', `驳回原因：${reason}\n请重新拍摄清晰的学生证或在读证明后再次提交。`, 'verify']
  );
  await logOperation({
    req, module: '认证审核', action: '驳回认证', targetType: 'verification', targetId: id,
    before: { status: 0 }, after: { status: 2 }, reason,
  });

  res.json({ code: 0, message: '已驳回' });
}));

module.exports = router;
