// 管理员权限中间件（需在 auth 之后使用）
module.exports = function admin(req, res, next) {
  if (req.userRole !== 1) return res.status(403).json({ code: 403, message: '无管理员权限' });
  next();
};
