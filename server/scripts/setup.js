// One-time setup: writes the settings file, creates the database and its user, and creates the tables.
// Usage: npm run setup   (asks for the database root password once; it is not saved anywhere)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { config, dataDir, dbTransport, defaultEnvFile, serverRoot } from '../src/config.js';
import { ask } from './prompt.js';

const envFile = process.env.CW_ENV_FILE || config.envFile || defaultEnvFile;
if (!fs.existsSync(envFile)) {
  fs.mkdirSync(path.dirname(envFile), { recursive: true });
  const example = fs.readFileSync(path.join(serverRoot, '..', '.env.example'), 'utf8');
  const password = crypto.randomBytes(24).toString('base64url');
  fs.writeFileSync(envFile, example.replace('DB_PASSWORD=change-me', `DB_PASSWORD=${password}`), { mode: 0o600 });
  console.log(`Wrote ${envFile} with a random database password.`);
  process.loadEnvFile(envFile);
  Object.assign(config.db, { password, user: process.env.DB_USER, database: process.env.DB_NAME, host: process.env.DB_HOST, port: Number(process.env.DB_PORT) });
} else {
  console.log(`Using ${envFile}`);
}
fs.mkdirSync(config.backupDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

const { host, port, user, password, database } = config.db;
if (!/^[A-Za-z0-9_]+$/.test(database) || !/^[A-Za-z0-9_]+$/.test(user)) throw new Error('DB_NAME and DB_USER may only use letters, digits and _');

let appCanConnect = true;
try { await (await mysql.createConnection(config.db)).end(); } catch { appCanConnect = false; }

if (!appCanConnect) {
  const rootUser = process.env.CW_DB_ROOT_USER || 'root';
  const rootPassword = process.env.CW_DB_ROOT_PASSWORD ?? await ask(`Database password for "${rootUser}" (empty if none): `, { hidden: true });
  const root = await mysql.createConnection({ ...dbTransport(host), host, port, user: rootUser, password: rootPassword });
  try {
    await root.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    // The app connects over TCP to 127.0.0.1, which MySQL may call either 'localhost' or '127.0.0.1'.
    for (const h of ['localhost', '127.0.0.1']) {
      await root.query('CREATE USER IF NOT EXISTS ?@? IDENTIFIED BY ?', [user, h, password]);
      await root.query('ALTER USER ?@? IDENTIFIED BY ?', [user, h, password]);
      // Only this one database, and no rights to create users or read files.
      await root.query(`GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, DROP, REFERENCES, LOCK TABLES ON \`${database}\`.* TO ?@?`, [user, h]);
    }
    console.log(`Database "${database}" and user "${user}" are ready.`);
  } finally {
    await root.end();
  }
}

const { migrate } = await import('../src/migrate.js');
await migrate();
console.log('\nNext: npm run admin:create   then   npm run build   and   npm start');
