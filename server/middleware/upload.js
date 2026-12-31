const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadBase = path.join(__dirname, '..', 'uploads');
const listingDir = path.join(uploadBase, 'listings');
const docsDir = path.join(uploadBase, 'documents');
const seedDir = path.join(uploadBase, 'seed');

[uploadBase, listingDir, docsDir, seedDir].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const DOC_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

function createStorage(targetDir) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.bin';
      const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, safeName);
    },
  });
}

const uploadListingPhotos = multer({
  storage: createStorage(listingDir),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WEBP, or GIF images are allowed for parking photos.'));
    }
    cb(null, true);
  },
});

const uploadVerificationDoc = multer({
  storage: createStorage(docsDir),
  limits: { fileSize: 6 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!DOC_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('Only PDF, JPG, PNG, or WEBP files are allowed for verification documents.'));
    }
    cb(null, true);
  },
});

module.exports = { uploadListingPhotos, uploadVerificationDoc, uploadBase, seedDir };
