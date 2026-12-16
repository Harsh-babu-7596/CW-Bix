import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { mockApi } from './mock/api.ts';

const api = { '/api': 'http://127.0.0.1:3000' };

export default defineConfig(({ mode }) => ({
  // mockApi only exists in `npm run dev:mock`. It is never part of a build.
  plugins: [react(), tailwindcss(), ...(mode === 'mock' ? [mockApi()] : [])],
  server: { port: 5173, host: '127.0.0.1', proxy: mode === 'mock' ? undefined : api },
  preview: { port: 8090, host: '127.0.0.1', strictPort: true, proxy: api, allowedHosts: ['.trycloudflare.com'] },
}));
