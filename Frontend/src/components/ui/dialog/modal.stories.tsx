import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { action } from 'storybook/actions';

import { Modal } from './modal';

const meta = {
  title: 'Dialogs/Modal',
  component: Modal,
  args: {
    title: 'Confirm action',
    busy: false,
    onClose: action('Dialog closed'),
    children: <p>Review the action before continuing.</p>,
  },
  render: function ModalWorkbench(args) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open dialog
        </button>
        {open && (
          <Modal
            {...args}
            onClose={(restoreFocus) => {
              args.onClose(restoreFocus);
              setOpen(false);
            }}
          />
        )}
      </>
    );
  },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Dismissible: Story = {};
export const Busy: Story = {
  args: { busy: true, children: <p role="status">Saving...</p> },
};
export const Narrow: Story = {
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
