import { defineConfig } from 'vitest/config';

// Unit tests run in Node: they cover logic and content, not the browser (that is e2e/).
export default defineConfig({
  test: { include: ['test/**/*.test.ts'], environment: 'node', restoreMocks: true },
});
