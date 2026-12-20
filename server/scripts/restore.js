// Replaces the database contents with a backup, and puts back any missing product photos. Usage: npm run db:restore -- <file.sql.gz>
// Asks you to type RESTORE first. Stop the website while restoring.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import zlib from 'node:zlib';
import { config } from '../src/config.js';
import { ask } from './prompt.js';

const file = process.argv[2];
if (!file || !fs.existsSync(file)) {
  console.error('Usage: npm run db:restore -- <path to computer-world-....sql.gz>');
  console.error(`Backups are in ${config.backupDir}`);
  process.exit(1);
}
const { host, port, user, password, database } = config.db;
const answer = process.env.CW_RESTORE_CONFIRM ?? await ask(`This replaces everything in "${database}" with ${file}.\nType RESTORE to continue: `);
if (answer !== 'RESTORE') { console.log('Cancelled. Nothing was changed.'); process.exit(0); }

const mysql = spawn(process.env.MYSQL || 'mysql', ['-h', host, '-P', String(port), '-u', user, '--default-character-set=utf8mb4', database],
  { env: { ...process.env, MYSQL_PWD: password }, stdio: ['pipe', 'inherit', 'inherit'] });
const exited = new Promise((resolve, reject) => { mysql.on('error', reject); mysql.on('close', resolve); });
try {
  const input = fs.createReadStream(file);
  await pipeline(file.endsWith('.gz') ? input.pipe(zlib.createGunzip()) : input, mysql.stdin);
  const code = await exited;
  if (code !== 0) throw new Error(`mysql exited with code ${code}`);
  const photos = path.join(config.backupDir, 'photos');
  if (fs.existsSync(photos)) fs.cpSync(photos, config.uploadDir, { recursive: true, force: false });
  console.log('Restore finished. Run `npm run db:migrate` in case the backup is older than the current code.');
} catch (err) {
  console.error(err.code === 'ENOENT' ? 'mysql was not found. Install it or set MYSQL to its full path.' : `Restore failed: ${err.message}`);
  process.exitCode = 1;
}
