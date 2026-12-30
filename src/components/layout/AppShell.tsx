import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileBottomNav } from './MobileBottomNav';
import { useToast } from '../../context/ToastContext';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface AppShellProps {
  children: React.ReactNode;
  user?: unknown;
  authError?: string | null;
}

/**
 * App frame. The aurora background is mounted once globally by App.tsx
 * (.aurora-bg, fixed, z-index -1); this shell stays transparent so it
 * shows through, and page content sits on glass surfaces above it.
 */
export const AppShell: React.FC<AppShellProps> = ({ children, authError }) => {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const { toastMessage, toastVariant } = useToast();

  const handleOpenNewRuleModal = () => {
    navigate('/rules?create=1');
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-transparent text-[var(--text-1)] antialiased relative font-sans">
      <a
        href="#pg-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:px-4 focus:py-2.5 focus:rounded-full focus:bg-violet-700 focus:text-white focus:font-bold"
      >
        Skip to content
      </a>

      {/* Workspace Sidebar (Desktop) */}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
      />

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative z-10">
        <Header onOpenNewRuleModal={handleOpenNewRuleModal} />

        <main
          id="pg-main-content"
          tabIndex={-1}
          className="pg-app-scroll flex-1 overflow-y-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8 lg:py-10 max-w-7xl w-full mx-auto outline-none"
        >
          {authError && (
            <div className="mb-4 p-3.5 rounded-2xl border border-amber-400/50 bg-amber-400/10 backdrop-blur-md text-sm font-medium text-amber-900 dark:text-amber-200 flex items-center gap-2" role="status">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Connection hiccup — some data may be stale. You are still signed in.</span>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile floating bottom navigation (< 1024px) */}
      <MobileBottomNav />

      {/* Toast Alert Notification */}
      <div aria-live={toastVariant === 'error' ? 'assertive' : 'polite'} aria-atomic="true">
        {toastMessage && (
          <div
            role={toastVariant === 'error' ? 'alert' : 'status'}
            className={`toast ${toastVariant === 'error' ? 'toast-error' : 'toast-success'} fixed bottom-28 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-[60] animate-fade-up`}
          >
            {toastVariant === 'error'
              ? <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" aria-hidden="true" />
              : <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />}
            <span className="min-w-0">{toastMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
};
