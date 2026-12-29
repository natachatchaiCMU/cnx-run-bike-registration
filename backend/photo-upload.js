const multer = require('multer');
const { HttpError } = require('./validation');

const maxPhotoBytes = 5 * 1024 * 1024;
const allowedTypes = new Set(['image/jpeg', 'image/png']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxPhotoBytes, files: 1, fields: 12 },
  fileFilter: (req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      callback(new HttpError(400, 'รูปต้องเป็นไฟล์ JPEG หรือ PNG เท่านั้น'));
      return;
    }
    callback(null, true);
  },
}).single('photo');

function photoUpload(req, res, next) {
  if (!req.is('multipart/form-data')) return next();
  upload(req, res, (error) => {
    if (!error) return next();
    if (error instanceof HttpError) return next(error);
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return next(new HttpError(400, 'รูปต้องมีขนาดไม่เกิน 5 MB'));
    }
    if (error instanceof multer.MulterError) {
      return next(new HttpError(400, 'ส่งรูปภาพไม่ถูกต้อง กรุณาเลือกไฟล์ใหม่'));
    }
    return next(error);
  });
}

function validatedPhoto(file, required = false) {
  if (!file) {
    if (required) throw new HttpError(400, 'กรุณาเลือกรูปเด็ก');
    return null;
  }
  const png = file.buffer.length >= 8
    && file.buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const jpeg = file.buffer.length >= 3
    && file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
  const detectedType = png ? 'image/png' : jpeg ? 'image/jpeg' : null;
  if (!detectedType || detectedType !== file.mimetype) {
    throw new HttpError(400, 'เนื้อหาไฟล์รูปไม่ตรงกับชนิด JPEG หรือ PNG');
  }
  return { data: file.buffer, mime: detectedType };
}

module.exports = { photoUpload, validatedPhoto };
