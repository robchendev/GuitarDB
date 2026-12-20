import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

import { notationRenderer } from './notation-renderer.ts';

export default defineConfig(({ mode, command }) => {
  const gitOptions = {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    encoding: 'utf8' as const,
  };
  const sourceCommit = execFileSync(
    'git',
    ['rev-parse', 'HEAD'],
    gitOptions,
  ).trim();
  if (
    command === 'build' &&
    execFileSync('git', ['status', '--porcelain'], gitOptions).trim()
  ) {
    throw new Error(
      'Production builds require a clean Git checkout so source links match the application.',
    );
  }
  const env = loadEnv(mode, process.cwd(), '');
  const proxy = {
    '/api': {
      target: env.API_PROXY_TARGET || 'http://localhost:5000',
      changeOrigin: true,
    },
  };
  return {
    define: {
      'import.meta.env.VITE_SOURCE_COMMIT': JSON.stringify(sourceCommit),
    },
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
