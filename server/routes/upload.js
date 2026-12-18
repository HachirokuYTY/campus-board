const router = require('express').Router();
const { randomUUID } = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const multer = require('multer');
const sharp = require('sharp');
const auth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const outputDir = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '../uploads'));
fs.mkdirSync(outputDir, { recursive: true });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } });

router.post('/', auth, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ code: 400, message: '请选择图片' });
  let image;
  try {
    const source = sharp(req.file.buffer, { limitInputPixels: 16_000_000 });
    const { format } = await source.metadata();
    if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('Unsupported image');
    image = await source.rotate().resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).jpeg({ quality: 84 }).toBuffer();
  } catch {
    return res.status(400).json({ code: 400, message: '请选择有效的 JPEG、PNG 或 WebP 图片' });
  }
  const filename = randomUUID() + '.jpg';
  await fs.promises.writeFile(path.join(outputDir, filename), image, { flag: 'wx' });
  const origin = process.env.PUBLIC_ORIGIN || 'http://127.0.0.1:' + (process.env.PORT || 3000);
  res.json({ code: 0, data: { url: origin + '/uploads/' + filename } });
}));

module.exports = router;
