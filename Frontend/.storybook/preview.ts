import type { Preview } from '@storybook/react-vite';

import '../src/styles.css';
import '../src/assets/fonts/roboto.css';

const preview: Preview = {
  parameters: {
    layout: 'padded',
    viewport: {
      options: {
        mobile: {
          name: 'Mobile (390px)',
          styles: { width: '390px', height: '844px' },
        },
        desktop: {
          name: 'Desktop (1280px)',
          styles: { width: '1280px', height: '900px' },
        },
      },
    },
  },
};

export default preview;
