const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { query } = require('./utils/db');
const asyncHandler = require('./utils/asyncHandler');

const { JWT_SECRET, WX_APPID, WX_SECRET, PUBLIC_ORIGIN, DB_USER, DB_PASSWORD } = process.env;
if (!JWT_SECRET || JWT_SECRET.length < 32 || !/^wx[0-9a-f]{16}$/i.test(WX_APPID || '') ||
    !/^[0-9a-f]{32}$/i.test(WX_SECRET || '') || !DB_USER || !DB_PASSWORD) {
  throw new Error('Missing server credentials. See server/.env.example.');
}
if (PUBLIC_ORIGIN && (PUBLIC_ORIGIN.endsWith('.invalid') || !/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(PUBLIC_ORIGIN))) {
  throw new Error('PUBLIC_ORIGIN must be an HTTPS origin without a path.');
}
if (process.env.NODE_ENV === 'production' && !PUBLIC_ORIGIN) {
  throw new Error('Set PUBLIC_ORIGIN before starting in production.');
}

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_LOCAL_PROXY === '1') app.set('trust proxy', 'loopback');
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});
app.use(express.json({ limit: '64kb' }));

function limit(max) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { code: 429, message: '请求过于频繁，请稍后重试' },
  });
}
app.use('/api/auth', limit(40), require('./routes/auth'));
app.use('/api/admin/auth', limit(60));
app.use('/api/admin', require('./routes/adminPc'));
app.use('/api/upload', limit(60), require('./routes/upload'));

for (const [route, router] of Object.entries({
  user: 'user', tasks: 'task', chat: 'chat', orders: 'order', member: 'member',
  badges: 'badge', stories: 'story', rank: 'rank', items: 'item',
  profile: 'profile', notifications: 'notification',
})) {
  app.use('/api/' + route, require('./routes/' + router));
}

app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, 'uploads')), {
  index: false, redirect: false,
}));

app.get('/healthz', asyncHandler(async (req, res) => {
  await query('SELECT 1');
  res.json({ code: 0, message: 'ok' });
}));

app.use((req, res) => res.status(404).json({ code: 404, message: '接口不存在' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ code: 413, message: '图片不能超过 5 MB' });
  if (err.status === 413) return res.status(413).json({ code: 413, message: '请求内容过大' });
  if (err.status === 400) return res.status(400).json({ code: 400, message: '请求内容无效' });
  console.error('Request failed', req.method, err.code || err.name);
  res.status(500).json({ code: 500, message: '服务器错误' });
});

const host = process.env.BIND_HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
app.listen(port, host, () => console.log('Campus API listening on ' + host + ':' + port));
