import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { HttpError } from '../lib/http.js';

/** The real type, from the first bytes of the file. What the browser claims is not trusted. */
export function imageType(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 100) return null;
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  return null;
}

/**
 * Stores a product photo and returns its address on this site. The name is made from the content, never from the visitor:
 * the same photo is stored once, a changed photo gets a new address, and so browsers may keep it for good.
 */
export async function savePhoto(bytes) {
  const type = imageType(bytes);
  if (!type) throw new HttpError(400, 'invalid', 'This is not a photo the website can use (JPEG or WebP)', { photo: 'type' });
  const name = `${crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 24)}.${type}`;
  await fs.mkdir(config.uploadDir, { recursive: true });
  try { await fs.writeFile(path.join(config.uploadDir, name), bytes, { flag: 'wx' }); } catch (err) { if (err.code !== 'EEXIST') throw err; }
  return `/uploads/${name}`;
}
