import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { App } from '@/app/index';

import './styles.css';

const root = document.getElementById('root');

if (!root) throw new Error('GuitarDB root element is missing.');

const app = createRoot(root);
flushSync(() => {
  document.querySelector('head > title')?.remove();
  app.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
