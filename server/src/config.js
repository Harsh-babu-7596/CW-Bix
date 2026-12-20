import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Secrets, uploads and backups live outside the project so a file server pointed at it cannot leak them.
export const dataDir = process.env.CW_DATA_DIR || path.join(os.homedir(), '.computer-world');
export const defaultEnvFile = path.join(dataDir, '.env');

const envFile = [process.env.CW_ENV_FILE, defaultEnvFile, path.join(serverRoot, '.env')]
  .find((f) => f && fs.existsSync(f));
if (envFile) process.loadEnvFile(envFile); // real environment variables still win

const e = process.env;

// Deploys (deploy/deploy.mjs) build each version into ~/.computer-world/releases/<commit> and write its name to
// ~/.computer-world/releases/CURRENT, so switching versions or rolling back is just a restart.
export const releasesDir = path.join(dataDir, 'releases');
const currentFile = path.join(releasesDir, 'CURRENT');
const release = !e.CLIENT_DIR && fs.existsSync(currentFile) ? fs.readFileSync(currentFile, 'utf8').trim() : null;
const releaseDir = release && /^[0-9a-f]{7,40}$/.test(release) && fs.existsSync(path.join(releasesDir, release, 'index.html'))
  ? path.join(releasesDir, release) : null;
const dbHost = e.DB_HOST || '127.0.0.1';
const bool = (v) => (v === undefined || v === '' ? undefined : /^(1|true|yes)$/i.test(v));

/**
 * How the app reaches MySQL/MariaDB, shared by the app, migrations and setup.
 * MySQL 8's default login (caching_sha2_password) sends the server's RSA key on the first login when there is no TLS.
 * That is only risky when someone could sit between app and database, which cannot happen on the same machine,
 * so key retrieval is allowed for loopback addresses only. A database on another machine must use TLS (DB_SSL=true).
 */
export function dbTransport(host = dbHost) {
  const loopback = ['127.0.0.1', 'localhost', '::1'].includes(host);
  const ssl = bool(e.DB_SSL) ?? false;
  return {
    allowPublicKeyRetrieval: bool(e.DB_ALLOW_PUBLIC_KEY_RETRIEVAL) ?? (loopback && !ssl),
    ...(ssl && { ssl: { rejectUnauthorized: true, ...(e.DB_SSL_CA && { ca: fs.readFileSync(e.DB_SSL_CA, 'utf8') }) } }),
  };
}

export const config = {
  envFile,
  port: Number(e.PORT || 3000),
  host: e.HOST || '127.0.0.1',
  production: e.NODE_ENV === 'production',
  publicUrl: (e.PUBLIC_URL || '').replace(/\/+$/, ''),
  sessionHours: Number(e.SESSION_HOURS || 12),
  /** Product photos added in the admin area, served at /uploads. */
  uploadDir: e.UPLOAD_DIR || path.join(dataDir, 'uploads'),
  backupDir: e.BACKUP_DIR || path.join(dataDir, 'backups'),
  clientDir: e.CLIENT_DIR || releaseDir || path.resolve(serverRoot, '../client/dist'),
  /** Commit of the running website build, when started by a deploy. */
  release: releaseDir ? release : null,
  db: {
    ...dbTransport(),
    host: dbHost,
    port: Number(e.DB_PORT || 3306),
    user: e.DB_USER || 'cw_app',
    password: e.DB_PASSWORD || '',
    database: e.DB_NAME || 'computer_world',
  },
};
