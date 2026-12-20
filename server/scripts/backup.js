// Writes a compressed copy of the database to the backup folder and keeps the newest 14, plus a copy of the product photos.
// Usage: npm run db:backup     (set MYSQLDUMP to the full path of mysqldump if it is not on PATH)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import zlib from 'node:zlib';
import { config } from '../src/config.js';

const KEEP = Number(process.env.BACKUP_KEEP || 14);
fs.mkdirSync(config.backupDir, { recursive: true });
const stamp = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
const file = path.join(config.backupDir, `computer-world-${stamp}.sql.gz`);
const { host, port, user, password, database } = config.db;

// The password goes in the environment, not the command line, so other users of the machine cannot see it.
const dump = spawn(process.env.MYSQLDUMP || 'mysqldump', ['-h', host, '-P', String(port), '-u', user,
  '--single-transaction', '--routines', '--no-tablespaces', '--default-character-set=utf8mb4', database],
{ env: { ...process.env, MYSQL_PWD: password }, stdio: ['ignore', 'pipe', 'inherit'] });
const exited = new Promise((resolve, reject) => { dump.on('error', reject); dump.on('close', resolve); });

try {
  await pipeline(dump.stdout, zlib.createGzip(), fs.createWriteStream(file, { mode: 0o600 }));
  const code = await exited;
  if (code !== 0) throw new Error(`mysqldump exited with code ${code}`);
  console.log(`Backup written: ${file} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
  const old = fs.readdirSync(config.backupDir).filter((f) => /^computer-world-.*\.sql\.gz$/.test(f)).sort().reverse().slice(KEEP);
  for (const f of old) fs.unlinkSync(path.join(config.backupDir, f));
  if (old.length) console.log(`Removed ${old.length} older backup(s).`);
  // Photos never change once stored, so only new ones need copying.
  if (fs.existsSync(config.uploadDir)) fs.cpSync(config.uploadDir, path.join(config.backupDir, 'photos'), { recursive: true, force: false });
} catch (err) {
  fs.rmSync(file, { force: true });
  console.error(err.code === 'ENOENT' ? 'mysqldump was not found. Install it or set MYSQLDUMP to its full path.' : `Backup failed: ${err.message}`);
  process.exitCode = 1;
}
