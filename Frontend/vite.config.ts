import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

import { notationRenderer } from './notation-renderer.ts';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxy = {
    '/api': {
      target: env.API_PROXY_TARGET || 'http://localhost:5000',
      changeOrigin: true,
    },
  };
  return {
    plugins: [react(), notationRenderer()],
    optimizeDeps: { exclude: ['@coderline/alphatab'] },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    css: {
      transformer: 'lightningcss',
      lightningcss: {
        targets: {
          chrome: 111 << 16,
          firefox: 114 << 16,
          safari: (16 << 16) | (4 << 8),
        },
      },
    },
    build: { cssTarget: ['chrome111', 'firefox114', 'safari16.4'] },
    server: { host: 'localhost', port: 5173, strictPort: true, proxy },
    preview: { host: 'localhost', port: 4173, strictPort: true, proxy },
  };
});
