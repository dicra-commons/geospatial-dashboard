import { useEffect } from 'react';
import toast, { Toaster, useToasterStore } from 'react-hot-toast';

const TOAST_LIMIT = 1;

const ToastCustom = () => {
  const { toasts } = useToasterStore();

  useEffect(() => {
    toasts
      .filter((t) => t.visible)
      .filter((_, i) => i >= TOAST_LIMIT)
      .forEach((t) => toast.remove(t.id));
  }, [toasts]);

  return (
    <Toaster
      position="bottom-center"
      reverseOrder={false}
      gutter={8}
      toastOptions={{
        className: 'toaster',
        duration: 3000,
        style: {
          padding: '16px 20px',
          textAlign: 'center',
          fontWeight: 600,
          fontSize: '16px',
          borderRadius: '12px',
          boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
          maxWidth: '400px',
        },
        success: {
          style: {
            background: '#28a745', // prominent green
            color: '#fff',
            fontSize: '16px',
            fontWeight: 700,
            letterSpacing: '0.5px',
          },
        },
        error: {
          style: {
            background: '#dc3545', // vibrant red
            color: '#fff',
            fontSize: '16px',
            fontWeight: 700,
            letterSpacing: '0.5px',
          },
        },
        custom: {
          style: {
            background: '#0d6efd',
            color: '#fff',
            fontSize: '16px',
            fontWeight: 700,
            letterSpacing: '0.5px',
          },
        },
      }}
    />
  );
};

export default ToastCustom;
