// Prepares the test database: tables, seed data and a throwaway admin account.
import crypto from 'node:crypto';

export default async function globalSetup() {
  const { config } = await import('../server/src/config.js');
  if (!/test/i.test(config.db.database)) {
    throw new Error(`Refusing to run browser tests against "${config.db.database}": the database name must contain "test".`);
  }
  const { migrate } = await import('../server/src/migrate.js');
  const { pool } = await import('../server/src/db.js');
  const bcrypt = (await import('../server/node_modules/bcryptjs/index.js')).default;
  await migrate(() => {});
  // Known starting state for the settings and catalogue the tests touch.
  await pool.query("UPDATE business_settings SET setting_value = '0' WHERE setting_key = 'auto_confirm'");
  await pool.query("UPDATE services SET enabled = 1");
  await pool.query("UPDATE service_centers SET enabled = 1");
  await pool.query("DELETE FROM blocked_dates");
  await pool.query("DELETE FROM products WHERE name LIKE 'E2E %'"); // shop.spec.js adds its own
  // A fresh random password each run, handed to the tests through the environment.
  process.env.E2E_ADMIN_USER = 'e2e-admin';
  process.env.E2E_ADMIN_PASSWORD = crypto.randomBytes(18).toString('base64url');
  const hash = await bcrypt.hash(process.env.E2E_ADMIN_PASSWORD, 4);
  await pool.query('INSERT INTO admins (username, password_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)', ['e2e-admin', hash]);
  await pool.end();
}
