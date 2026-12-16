import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Secrets, uploads and backups live outside the project so a file server pointed at it cannot leak them.
export const dataDir = path.join(os.homedir(), '.computer-world');
export const defaultEnvFile = path.join(dataDir, '.env');

const envFile = [process.env.CW_ENV_FILE, defaultEnvFile, path.join(serverRoot, '.env')]
  .find((f) => f && fs.existsSync(f));
if (envFile) process.loadEnvFile(envFile); // real environment variables still win

const e = process.env;
export const config = {
  envFile,
  port: Number(e.PORT || 3000),
  host: e.HOST || '127.0.0.1',
  production: e.NODE_ENV === 'production',
  publicUrl: (e.PUBLIC_URL || '').replace(/\/+$/, ''),
  sessionHours: Number(e.SESSION_HOURS || 12),
  uploadDir: e.UPLOAD_DIR || path.join(dataDir, 'uploads'),
  backupDir: e.BACKUP_DIR || path.join(dataDir, 'backups'),
  clientDir: path.resolve(serverRoot, '../client/dist'),
  db: {
    host: e.DB_HOST || '127.0.0.1',
    port: Number(e.DB_PORT || 3306),
    user: e.DB_USER || 'cw_app',
    password: e.DB_PASSWORD || '',
    database: e.DB_NAME || 'computer_world',
  },
};
