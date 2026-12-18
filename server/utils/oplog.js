// 统一操作日志写入：所有后台写操作都必须调用
const { query } = require('./db');

function clientIp(req) {
  const forwarded = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (forwarded) return forwarded;
  const socketIp = (req.socket && req.socket.remoteAddress) || '';
  return socketIp.replace('::ffff:', '') || '127.0.0.1';
}

function safeJson(value) {
  if (value === null || value === undefined) return null;
  const json = JSON.stringify(value);
  return json.length > 4000 ? json.slice(0, 4000) : json;
}

/**
 * @param {object} opts
 * @param {object} opts.req        express 请求（取管理员信息与 IP）
 * @param {string} opts.module     模块，如「任务审核」
 * @param {string} opts.action     动作，如「审核通过」
 * @param {string} [opts.targetType]
 * @param {string|number} [opts.targetId]
 * @param {object} [opts.before]   变更前快照
 * @param {object} [opts.after]    变更后快照
 * @param {number} [opts.amount]   涉及金额
 * @param {string} [opts.reason]   原因（危险操作必填）
 */
function logOperation(opts) {
  const req = opts.req || {};
  const admin = req.admin || {};
  const adminId = opts.adminId !== undefined ? opts.adminId : admin.id || null;
  const adminName = opts.adminName !== undefined ? opts.adminName : admin.name || '';

  const sql = `INSERT INTO operation_logs
    (admin_id, admin_name, module, action, target_type, target_id, before_json, after_json, amount, reason, ip)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`;
  const params = [
    adminId,
    adminName,
    opts.module || '',
    opts.action || '',
    opts.targetType || '',
    opts.targetId === undefined || opts.targetId === null ? '' : String(opts.targetId),
    safeJson(opts.before),
    safeJson(opts.after),
    Number(opts.amount) || 0,
    (opts.reason || '').slice(0, 500),
    clientIp(req),
  ];

  // 日志失败不影响主流程，仅打印错误
  return query(sql, params).catch(err => {
    console.error('[oplog] 写入失败：', err.message);
  });
}

module.exports = { logOperation, clientIp };
