// Browser tests against the real server and a real (test) database.
// Needs: client built (npm run build), database settings in the environment or CW_ENV_FILE,
// and a database whose name contains "test". See README "Tests".
import os from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_PORT || 3100);
const ci = Boolean(process.env.CI);

export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.js',
  fullyParallel: false,
  workers: 1, // one shared database and one server, so tests run in order
  retries: ci ? 1 : 0,
  forbidOnly: ci,
  reporter: ci ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    // Locally use the installed Chrome; CI installs Playwright's own Chromium.
    ...(ci ? {} : { channel: 'chrome' }),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], ...(ci ? {} : { channel: 'chrome' }) } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } }, testMatch: /admin|public|shop|theme/ },
  ],
  webServer: {
    command: 'node ../server/src/index.js',
    url: `http://127.0.0.1:${port}/api/health`,
    env: { ...process.env, UPLOAD_DIR: path.join(os.tmpdir(), 'cw-e2e-uploads'), PORT: String(port), HOST: '127.0.0.1', NODE_ENV: 'development' },
    reuseExistingServer: !ci,
    timeout: 60_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
