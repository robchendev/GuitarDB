import { useEffect } from 'react';
import toast, { Toaster, useToasterStore } from 'react-hot-toast';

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
      toastOptions={{
        duration: 4000,
        style: {
          borderRadius: '4px',
          maxWidth: 'min(350px, calc(100vw - 32px))',
          overflowWrap: 'anywhere',
        },
      }}
    />
  );
}
