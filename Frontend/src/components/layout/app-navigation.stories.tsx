import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { action } from 'storybook/actions';

import { AppNavigation } from './app-navigation';

type NavigationStory = ComponentProps<typeof AppNavigation> & {
  initialPath: string;
};

function RoutePreview() {
  const location = useLocation();
  return (
    <main
      id="main-content"
      tabIndex={-1}
      style={{
        padding: 24,
        minHeight: 'calc(100vh - 60px)',
        background: 'var(--color-page)',
      }}
    >
      <p>
        Current route: <code>{location.pathname}</code>
      </p>
      <p>Local navigation preview; no API requests.</p>
    </main>
  );
}

const meta = {
  title: 'Layout/App Navigation',
  component: AppNavigation,
  parameters: { layout: 'fullscreen' },
  args: {
    username: null,
    isAdmin: false,
    onSignOut: action('Sign out requested'),
    initialPath: '/guitars',
  },
  argTypes: {
    initialPath: {
      control: 'select',
      options: [
        '/guitars',
        '/users',
        '/admin/users',
        '/admin/guitars',
        '/admin/brands',
        '/admin/luthiers',
        '/admin/guitarists',
      ],
    },
  },
  render: function NavigationWorkbench({ initialPath, ...args }) {
    return (
      <MemoryRouter key={initialPath} initialEntries={[initialPath]}>
        <AppNavigation {...args} />
        <RoutePreview />
      </MemoryRouter>
    );
  },
} satisfies Meta<NavigationStory>;

export default meta;
type Story = StoryObj<typeof meta>;

const openSidebar: Story['play'] = ({ canvasElement }) => {
  const button = canvasElement.querySelector<HTMLButtonElement>(
    'button[aria-label="Open navigation"]',
  );
  if (!button) throw new Error('Navigation opener is unavailable.');
  button.focus();
  button.click();
};

const openUserMenu: Story['play'] = ({ canvasElement }) => {
  const summary = canvasElement.querySelector('summary');
  if (!summary) throw new Error('User menu is unavailable.');
  summary.click();
};

export const DesktopSignedOut: Story = {};
export const DesktopMember: Story = {
  args: { username: 'guitar-contributor' },
};
export const DesktopUserMenu: Story = {
  args: { username: 'guitar-contributor' },
  play: openUserMenu,
};
export const DesktopSidebar: Story = {
  play: openSidebar,
};
export const UsersNavigation: Story = {
  args: { initialPath: '/users' },
  play: openSidebar,
};
export const AdminNavigation: Story = {
  args: {
    username: 'catalog-admin',
    isAdmin: true,
    initialPath: '/admin/users',
  },
  play: openSidebar,
};
export const MobileSignedOut: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
export const MobileMember: Story = {
  args: { username: 'guitar-contributor01' },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
export const MobileSidebar: Story = {
  args: { username: 'guitar-contributor01' },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  play: openSidebar,
};
export const MobileAdminNavigation: Story = {
  args: {
    username: 'catalog-admin',
    isAdmin: true,
    initialPath: '/admin/guitars',
  },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  play: openSidebar,
};
export const MobileUserMenu: Story = {
  args: { username: 'guitar-contributor01' },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  play: openUserMenu,
};
export const MobileShortUserMenu: Story = {
  args: { username: 'alex' },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  play: openUserMenu,
};
export const MobileAdminUserMenu: Story = {
  args: {
    username: 'catalog-admin',
    isAdmin: true,
    initialPath: '/admin/users',
  },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  play: openUserMenu,
};
export const MobileLongAdminUserMenu: Story = {
  args: {
    username: 'guitar-contributor01',
    isAdmin: true,
    initialPath: '/admin/users',
  },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  play: openUserMenu,
};
