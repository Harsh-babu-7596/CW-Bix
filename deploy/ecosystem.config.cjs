// pm2 keeps the website running and restarts it if it stops. Used by deploy.mjs:
//   pm2 startOrReload deploy/ecosystem.config.cjs --update-env
// Once per machine, make pm2 start at boot: `pm2 startup` (Linux) or `npm i -g pm2-windows-startup && pm2-startup install` (Windows).
const path = require('node:path');

module.exports = {
  apps: [{
    name: process.env.PM2_APP || 'computer-world',
    script: 'server/src/index.js',
    cwd: path.resolve(__dirname, '..'),
    env: { NODE_ENV: 'production' },
    autorestart: true,
    restart_delay: 3000,
    max_restarts: 50,
    kill_timeout: 6000, // the server closes connections cleanly on SIGINT
    max_memory_restart: '300M',
    time: true,
  }],
};
