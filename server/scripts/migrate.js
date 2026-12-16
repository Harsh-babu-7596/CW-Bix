import { migrate } from '../src/migrate.js';

migrate().catch((err) => {
  console.error(`Migration failed: ${err.code ?? ''} ${err.message}`);
  process.exit(1);
});
