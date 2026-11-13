import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: [
    '../src/components/**/*.stories.tsx',
    '../src/features/guitars/components/guitar-form-view.stories.tsx',
  ],
  addons: [],
  core: { disableTelemetry: true },
};

export default config;
