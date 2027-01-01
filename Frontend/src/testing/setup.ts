import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { signOut } from '@/stores/session';

import { bootTheme } from './theme';

// Use browser checks for native dialog behavior.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  if (!this.open) return;
  this.open = false;
  this.dispatchEvent(new Event('close'));
};
window.scrollTo = () => {};
window.matchMedia = (query) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false,
});
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

beforeEach(() => {
  localStorage.clear();
  bootTheme();
  signOut();
  queryClient.setDefaultOptions({
    queries: { retry: false, gcTime: Infinity },
    mutations: { retry: false, gcTime: Infinity },
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(() => {
      throw new Error(
        'Unexpected network request. Configure the test boundary.',
      );
    }),
  );
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.useRealTimers();
});
