import React, { createContext, useContext, useRef, useState, useCallback } from 'react';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastContextValue {
  toastMessage: string | null;
  toastVariant: ToastVariant;
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue>({
  toastMessage: null,
  toastVariant: 'success',
  showToast: () => {},
});

function inferVariant(message: string): ToastVariant {
  return /^(failed|unable|error|could not|sign out failed)/i.test(message.trim()) ? 'error' : 'success';
}

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVariant, setToastVariant] = useState<ToastVariant>('success');
  const timer = useRef<number | null>(null);

  const showToast = useCallback((message: string, variant?: ToastVariant) => {
    if (timer.current) window.clearTimeout(timer.current);
    setToastMessage(message);
    setToastVariant(variant ?? inferVariant(message));
    timer.current = window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 4500);
  }, []);

  return (
    <ToastContext.Provider value={{ toastMessage, toastVariant, showToast }}>
      {children}
    </ToastContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
