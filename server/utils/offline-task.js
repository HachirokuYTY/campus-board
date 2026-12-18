const { transaction } = require('./db');
const { TYPES, changeBalance } = require('./balance');

async function offlineTask(id, reason, connection) {
  async function apply(conn) {
    const [[task]] = await conn.query('SELECT id, status FROM tasks WHERE id = ? FOR UPDATE', [id]);
    if (!task || ![0, 1, 2, 3].includes(task.status)) return false;
    const [orders] = await conn.query('SELECT * FROM orders WHERE task_id = ? AND status = 0 FOR UPDATE', [id]);
    if (orders.length !== 1) return false;
    const [order] = orders;
    await conn.query('UPDATE orders SET status = 2, settled_at = NOW() WHERE id = ?', [order.id]);
    await changeBalance(conn, order.publisher_id, order.amount, TYPES.REFUND, {
      refType: 'task', refId: id, remark: '任务下架退回积分',
    });
    await conn.query('UPDATE tasks SET status = 5, review_reason = ? WHERE id = ?', [reason, id]);
    return true;
  }
  return connection ? apply(connection) : transaction(apply);
}

module.exports = { offlineTask };
