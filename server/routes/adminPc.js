// PC 管理后台聚合路由
// 网页管理后台使用独立的管理员身份
const router = require('express').Router();

router.use('/auth', require('./adminAuth'));
router.use('/dashboard', require('./adminDashboard'));
router.use('/verify', require('./adminVerify'));
router.use('/', require('./adminUsers'));
router.use('/', require('./adminTasks'));
router.use('/', require('./adminDisputes'));
router.use('/', require('./adminSearch'));
// 第二批模块
router.use('/', require('./adminItems'));
router.use('/', require('./adminReports'));
router.use('/', require('./adminContent'));
router.use('/', require('./adminMember'));
router.use('/', require('./adminSystem'));
router.use('/', require('./adminLogs'));

module.exports = router;
