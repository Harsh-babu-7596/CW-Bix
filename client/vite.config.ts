import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { mockApi } from './mock/api.ts';
import { hashClasses } from './scripts/hash-classes.ts';

const api = { '/api': 'http://127.0.0.1:3000', '/uploads': 'http://127.0.0.1:3000' };

export default defineConfig(({ mode }) => ({
  // mockApi only exists in `npm run dev:mock`. It is never part of a build.
  plugins: [react(), tailwindcss(), hashClasses(), ...(mode === 'mock' ? [mockApi()] : [])],
  build: {
    // Set CW_OUT_DIR to build somewhere else (for example to check a change while the live site keeps running).
    outDir: process.env.CW_OUT_DIR || 'dist',
    // Component CSS files are combined into one stylesheet that is linked from every prerendered page.
    // Split per page, a page's styles would only arrive with its JavaScript: unstyled pages without JS, and a visible jump.
    cssCodeSplit: false,
  },
  server: { port: 5173, host: '127.0.0.1', proxy: mode === 'mock' ? undefined : api },
  preview: { port: 8090, host: '127.0.0.1', strictPort: true, proxy: api, allowedHosts: ['.trycloudflare.com'] },
}));
