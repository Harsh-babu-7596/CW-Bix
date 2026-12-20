// Creates an admin, or sets a new password for an existing one (which also signs them out everywhere).
// Usage: npm run admin:create   (asks for the username and password; nothing is passed on the command line)
import bcrypt from 'bcryptjs';
import { BCRYPT_COST, passwordRule } from '../src/auth.js';
import { pool } from '../src/db.js';
import { ask } from './prompt.js';

try {
  const username = (process.env.CW_ADMIN_USER || await ask('Admin email or username: ')).toLowerCase();
  if (!/^[a-z0-9._@+-]{3,50}$/.test(username)) throw new Error('Use an email address, or 3-50 letters, digits, dots, dashes or underscores.');
  const password = process.env.CW_ADMIN_PASSWORD || await ask('Password (at least 10 characters): ', { hidden: true });
  const rule = passwordRule.safeParse(password);
  if (!rule.success) throw new Error(rule.error.issues[0].message);
  if (!process.env.CW_ADMIN_PASSWORD && password !== await ask('Type it again: ', { hidden: true })) throw new Error('The passwords do not match.');
  const hash = await bcrypt.hash(password, BCRYPT_COST);
  const [r] = await pool.query('INSERT INTO admins (username, password_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), password_hash = VALUES(password_hash)', [username, hash]);
  await pool.query('DELETE FROM admin_sessions WHERE admin_id = ?', [r.insertId]);
  console.log(r.affectedRows === 1 ? `Admin "${username}" created.` : `Password for "${username}" changed. Their old sessions were signed out.`);
} catch (err) {
  console.error(err.code ? `Database error: ${err.code}. Is MySQL/MariaDB running, and has \`npm run setup\` been done?` : err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
