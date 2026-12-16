import mysql from 'mysql2/promise';
import { config } from './config.js';

export const pool = mysql.createPool({
  ...config.db,
  charset: 'utf8mb4',
  timezone: 'Z',
  dateStrings: true,
  decimalNumbers: true,
  connectionLimit: 6,
  connectTimeout: 5000,
});
pool.on('connection', (c) => c.query("SET time_zone = '+00:00'"));

export const query = async (sql, params = []) => (await pool.query(sql, params))[0];
export const one = async (sql, params = []) => (await query(sql, params))[0];

const RETRY = new Set(['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT']);

/** Runs fn in a READ COMMITTED transaction, retrying when the database reports a deadlock. */
export async function transaction(fn, attempts = 5) {
  for (let i = 1; ; i++) {
    const conn = await pool.getConnection();
    try {
      await conn.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback().catch(() => {});
      if (!RETRY.has(err.code) || i >= attempts) throw err;
      await new Promise((r) => setTimeout(r, 20 * i + Math.random() * 40));
    } finally {
      conn.release();
    }
  }
}

/** 'YYYY-MM-DD HH:MM:SS' (UTC in the database) to ISO 8601 */
export const iso = (v) => (v ? v.replace(' ', 'T') + 'Z' : null);
