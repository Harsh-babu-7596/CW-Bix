import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { config } from '../config.js';
import { one, query } from '../db.js';
import { snapshot } from '../lib/metrics.js';
import { addDays, nowIST } from '../lib/time.js';

const GB = 1024 ** 3, DAY = 864e5;

async function lastBackup() {
  const names = (await fs.readdir(config.backupDir).catch(() => [])).filter((f) => /^computer-world-.*\.sql\.gz$/.test(f)).sort();
  if (!names.length) return null;
  return (await fs.stat(path.join(config.backupDir, names.at(-1)))).mtime;
}

async function freeDisk() {
  const s = await fs.statfs(config.uploadDir).catch(() => fs.statfs(os.homedir())).catch(() => null);
  return s && s.bavail * s.bsize;
}

let outside = { at: 0, promise: null };
/** Opens the public address like a visitor would, at most once a minute. null = no address configured. */
function reachable() {
  if (!config.publicUrl) return null;
  if (Date.now() - outside.at > 60_000) {
    outside = { at: Date.now(), promise: fetch(`${config.publicUrl}/api/health`, { signal: AbortSignal.timeout(6000) }).then((r) => r.ok, () => false) };
  }
  return outside.promise;
}

/** Everything on the Health page in one answer. `level`: ok, warn (look at it soon) or bad (customers are affected). */
export async function health() {
  const start = performance.now();
  await one('SELECT 1 AS up');
  const dbMs = Math.round(performance.now() - start);

  const today = nowIST().date, from = addDays(today, -13);
  // created_at is UTC; the shop's day starts 5:30 hours earlier.
  const perDay = (table) => query(`SELECT DATE_FORMAT(created_at + INTERVAL 330 MINUTE, '%Y-%m-%d') AS day, COUNT(*) AS n FROM ${table} WHERE created_at >= ? - INTERVAL 330 MINUTE GROUP BY day`, [`${from} 00:00:00`]);
  const [totals, size, bookings, orders, backup, disk, online] = await Promise.all([
    one(`SELECT (SELECT COUNT(*) FROM customers) AS customers, (SELECT COUNT(*) FROM customers WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY) AS newCustomers,
      (SELECT COUNT(*) FROM appointments) AS bookings, (SELECT COUNT(*) FROM orders) AS orders, (SELECT COUNT(*) FROM customer_enquiries) AS enquiries,
      (SELECT COUNT(*) FROM admin_sessions WHERE expires_at > UTC_TIMESTAMP()) AS staffSessions`),
    one('SELECT COALESCE(SUM(data_length + index_length), 0) AS bytes FROM information_schema.tables WHERE table_schema = DATABASE()'),
    perDay('appointments'), perDay('orders'), lastBackup(), freeDisk(), reachable(),
  ]);
  const count = (rows, day) => rows.find((r) => r.day === day)?.n ?? 0;
  const days = Array.from({ length: 14 }, (_, i) => { const day = addDays(from, i); return { day, bookings: count(bookings, day), orders: count(orders, day) }; });

  const live = snapshot(), free = os.freemem(), backupDays = backup && (Date.now() - backup) / DAY;
  const lastHour = live.perHour.at(-1);
  const checks = [
    online === null ? { name: 'Open from the internet', level: 'warn', text: 'No public address is set (PUBLIC_URL)' }
      : { name: 'Open from the internet', level: online ? 'ok' : 'bad', text: online ? config.publicUrl.replace('https://', '') : 'The public address does not answer. Check the internet connection and the Cloudflare tunnel.' },
    { name: 'Database', level: dbMs > 200 ? 'warn' : 'ok', text: `Answers in ${dbMs} ms` },
    { name: 'Speed', level: live.api.slowMs > 1500 ? 'bad' : live.api.slowMs > 500 ? 'warn' : 'ok', text: live.api.slowMs === null ? 'No requests in the last 5 minutes' : `95 of 100 requests finish within ${live.api.slowMs} ms` },
    { name: 'Errors', level: lastHour.errors > 10 ? 'bad' : lastHour.errors ? 'warn' : 'ok', text: `${lastHour.errors} in the last hour` },
    { name: 'Memory', level: free < 0.3 * GB ? 'bad' : free < 1 * GB ? 'warn' : 'ok', text: `${(free / GB).toFixed(1)} GB free of ${(os.totalmem() / GB).toFixed(0)} GB` },
    disk === null ? { name: 'Disk', level: 'warn', text: 'Could not be read' }
      : { name: 'Disk', level: disk < 2 * GB ? 'bad' : disk < 10 * GB ? 'warn' : 'ok', text: `${Math.round(disk / GB)} GB free` },
    { name: 'Backup', level: !backup || backupDays > 7 ? 'bad' : backupDays > 2 ? 'warn' : 'ok', text: !backup ? 'No backup yet. Run: npm run db:backup' : backupDays < 1 ? 'Made in the last 24 hours' : `Last one ${Math.floor(backupDays)} days ago` },
  ];
  return {
    now: new Date().toISOString(), checks, live, totals, days,
    server: { node: process.version, memoryMb: Math.round(process.memoryUsage().rss / 1024 ** 2), databaseMb: Math.round(size.bytes / 1024 ** 2 * 10) / 10, release: config.release },
  };
}
