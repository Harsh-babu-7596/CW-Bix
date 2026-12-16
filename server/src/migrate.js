import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { config, serverRoot } from './config.js';
import { seed } from './seed.js';

/** Applies new files in migrations/ once, in name order, then adds any missing seed rows. */
export async function migrate(log = console.log) {
  const conn = await mysql.createConnection({ ...config.db, multipleStatements: true, charset: 'utf8mb4' });
  try {
    await conn.query("SET time_zone = '+00:00'");
    await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(100) PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    const [done] = await conn.query('SELECT name FROM schema_migrations');
    const applied = new Set(done.map((r) => r.name));
    const dir = path.join(serverRoot, 'migrations');
    for (const name of (await fs.readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
      if (applied.has(name)) continue;
      await conn.query(await fs.readFile(path.join(dir, name), 'utf8'));
      await conn.query('INSERT INTO schema_migrations (name) VALUES (?)', [name]);
      log(`Applied ${name}`);
    }
    await seed(conn);
    log('Database is up to date.');
  } finally {
    await conn.end();
  }
}
