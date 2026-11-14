import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: [
    '../src/app/**/*.stories.tsx',
    '../src/components/**/*.stories.tsx',
    '../src/features/**/*.stories.tsx',
  ],
  addons: [],
  staticDirs: ['../public'],
  core: { disableTelemetry: true },
};

export default config;
