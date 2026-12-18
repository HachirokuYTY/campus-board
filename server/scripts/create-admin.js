const path = require('node:path');
const crypto = require('node:crypto');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { pool, query } = require('../utils/db');

async function main() {
  const account = (process.argv[2] || '').trim();
  const password = process.env.ADMIN_INITIAL_PASSWORD || '';
  if (!/^[A-Za-z0-9_.-]{3,32}$/.test(account) || password.length < 16 || password.length > 128) {
    throw new Error('Provide a 3–32 character account and ADMIN_INITIAL_PASSWORD (16–128 characters).');
  }
  if ((await query('SELECT id FROM admins WHERE account = ?', [account])).length) {
    throw new Error('Account already exists.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  await query(
    'INSERT INTO admins (account, password_hash, password_salt, name, role_code, status) VALUES (?, ?, ?, ?, ?, 1)',
    [account, hash, salt, account, 'super']
  );
  console.log('Administrator created.');
}

main().catch(error => {
  console.error(error.code || error.message);
  process.exitCode = 1;
}).finally(() => pool.end());
