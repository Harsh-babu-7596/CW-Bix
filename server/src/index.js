import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';

if (config.production && !config.db.password) {
  console.error('DB_PASSWORD is empty. Run `npm run setup` first (it writes ~/.computer-world/.env).');
  process.exit(1);
}

const server = createApp().listen(config.port, config.host, () => {
  console.log(`Computer World server on http://${config.host}:${config.port} (${config.production ? 'production' : 'development'})`);
  console.log(config.envFile ? `Settings from ${config.envFile}` : 'No .env file found: using defaults and environment variables');
});
server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${config.port} is already in use.` : err.message);
  process.exit(1);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    console.log('Shutting down...');
    server.close(() => pool.end().finally(() => process.exit(0)));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
