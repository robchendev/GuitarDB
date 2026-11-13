import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: [
    '../src/components/**/*.stories.tsx',
    '../src/features/**/*.stories.tsx',
  ],
  addons: [],
  core: { disableTelemetry: true },
};

export default config;
