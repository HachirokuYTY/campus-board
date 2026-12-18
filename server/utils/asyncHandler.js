// 包装异步路由，统一把异常交给全局错误处理中间件
module.exports = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
