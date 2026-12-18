import { mergeConfig } from 'vite';
import { defineConfig } from 'vitest/config';

import viteConfig from './vite.config.ts';

export default defineConfig((environment) =>
  mergeConfig(
    typeof viteConfig === 'function' ? viteConfig(environment) : viteConfig,
    {
      test: {
        environment: 'jsdom',
        setupFiles: ['./src/testing/setup.ts'],
        include: ['src/**/*.test.{ts,tsx}'],
        clearMocks: true,
        restoreMocks: true,
        unstubGlobals: true,
        server: { deps: { inline: ['@coderline/alphatab'] } },
      },
    },
  ),
);
