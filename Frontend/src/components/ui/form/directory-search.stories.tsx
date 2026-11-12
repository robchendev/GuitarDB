import type { Meta, StoryObj } from '@storybook/react-vite';
import { action } from 'storybook/actions';

import { DirectorySearch } from './directory-search';

const meta = {
  title: 'Forms/Directory Search',
  component: DirectorySearch,
  args: {
    label: 'Username',
    initial: '',
    maxLength: 20,
    onSearch: action('Search query'),
  },
} satisfies Meta<typeof DirectorySearch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Stacked: Story = {};
export const Inline: Story = { args: { inline: true } };
export const SelectedQuery: Story = {
  args: { initial: 'guitar-contributor', inline: true },
};
export const Narrow: Story = {
  args: { inline: true },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
