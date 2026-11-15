import { useEffect } from 'react';
import toast, { Toaster, useToasterStore } from 'react-hot-toast';

import { Z_INDEX_RECORD } from '@/config/z-index-record';

export function Notification() {
  const { toasts } = useToasterStore();
  useEffect(() => {
    toasts
      .filter((item) => item.visible)
      .slice(5)
      .forEach((item) => toast.dismiss(item.id));
  }, [toasts]);
  return (
    <Toaster
      position="top-center"
      containerStyle={{ zIndex: Z_INDEX_RECORD.feedback }}
      toastOptions={{
        duration: 4000,
        style: {
          borderRadius: '4px',
          maxWidth: 'min(350px, calc(100vw - 32px))',
          overflowWrap: 'anywhere',
          background: 'var(--overlay-bgColor)',
          color: 'var(--fgColor-default)',
          border: '1px solid var(--borderColor-default)',
          boxShadow: 'var(--shadow-floating-medium)',
        },
        success: {
          iconTheme: {
            primary: 'var(--fgColor-success)',
            secondary: 'var(--bgColor-default)',
          },
        },
        error: {
          iconTheme: {
            primary: 'var(--fgColor-danger)',
            secondary: 'var(--bgColor-default)',
          },
        },
        loading: {
          iconTheme: {
            primary: 'var(--fgColor-accent)',
            secondary: 'var(--bgColor-muted)',
          },
        },
      }}
    />
  );
}
