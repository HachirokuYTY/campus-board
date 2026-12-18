// 余额变动统一入口：改余额 + 写流水，二者必须在同一事务内
// exec 可以是 pool，也可以是事务连接 conn（事务场景必须传 conn）

const TYPES = {
  RECHARGE: 'recharge',   // 充值
  FREEZE: 'freeze',       // 发布委托冻结（出账）
  SETTLE: 'settle',       // 验收结算（入账）
  REFUND: 'refund',       // 取消/驳回退款（入账）
  WITHDRAW: 'withdraw',   // 提现打款（出账）
  ARBITRATE: 'arbitrate', // 仲裁资金（入/出）
};

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

/**
 * @param {object} exec        pool 或 事务连接
 * @param {number} userId      用户ID
 * @param {number} delta       变动金额，正=入账，负=出账
 * @param {string} type        流水类型，见 TYPES
 * @param {object} extra       { refType, refId, remark }
 * @returns {Promise<number>}  变动后余额
 */
async function changeBalance(exec, userId, delta, type, extra = {}) {
  const amount = round2(delta);
  if (!amount) return null;

  await exec.query('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, userId]);

  const [rows] = await exec.query('SELECT balance FROM users WHERE id = ?', [userId]);
  const balanceAfter = rows[0] ? round2(rows[0].balance) : 0;

  await exec.query(
    `INSERT INTO balance_logs (user_id, type, amount, balance_after, ref_type, ref_id, remark)
     VALUES (?,?,?,?,?,?,?)`,
    [userId, type, amount, balanceAfter, extra.refType || '', extra.refId || 0, extra.remark || '']
  );

  return balanceAfter;
}

module.exports = { changeBalance, TYPES, round2 };
