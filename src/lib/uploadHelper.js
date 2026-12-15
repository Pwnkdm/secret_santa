import fs from 'fs';
import path from 'path';

export const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');

export async function saveUploadedPhoto(roomCode, file) {
  if (!file || typeof file.arrayBuffer !== 'function') {
    throw new Error('Invalid image upload');
  }
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Only image files are allowed.');
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > 10 * 1024 * 1024) {
    throw new Error('Image exceeds 10MB limit.');
  }

  const code = roomCode.toUpperCase();
  const dir = path.join(UPLOADS_ROOT, code);
  fs.mkdirSync(dir, { recursive: true });

  const ext = path.extname(file.name || '.jpg') || '.jpg';
  const base = path
    .basename(file.name || 'photo', ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);

  const filename = `${Date.now()}-${base}${ext}`;
  fs.writeFileSync(path.join(dir, filename), bytes);
  return `/api/uploads/${code}/${filename}`;
}
