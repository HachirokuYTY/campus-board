const mysql = require('mysql2/promise');
require('dotenv').config();

// 使用连接池
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'campus_task',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,      // 日期列返回 "YYYY-MM-DD HH:mm:ss" 字符串
  decimalNumbers: true,   // DECIMAL 返回 number，便于前端展示/计算
  charset: 'utf8mb4',
});

module.exports = pool;
