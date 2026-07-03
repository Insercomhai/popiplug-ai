import fs from 'node:fs/promises';
import path from 'node:path';

export const storageDir = process.env.STORAGE_DIR || path.resolve('storage');
export const uploadDir = path.join(storageDir, 'uploads');
export const renderDir = path.join(storageDir, 'renders');
export const tempDir = path.join(storageDir, 'temp');

export async function ensureStorage() {
  await Promise.all([uploadDir, renderDir, tempDir].map((dir) => fs.mkdir(dir, { recursive: true })));
}

export async function checkStorage() {
  try {
    await ensureStorage();
    await fs.access(uploadDir);
    await fs.access(renderDir);
    await fs.access(tempDir);
    return 'ok';
  } catch (error) {
    return 'error';
  }
}
