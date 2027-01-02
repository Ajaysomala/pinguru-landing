import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileDrawer } from './MobileDrawer';
import { MobileBottomNav } from './MobileBottomNav';
import { useToast } from '../../context/ToastContext';
import type { User } from '../../lib/types';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface AppShellProps {
  children: React.ReactNode;
  user?: unknown;
  authError?: string | null;
}

/**
 * App frame: restored sidebar navigation (Dashboard, Automations,
 * Connect Instagram, Analytics, Contacts, Plan & Billing, Settings,
 * Support, profile, log out) in the clear flat light theme. Desktop
 * shows the sidebar beside the header; phones get a drawer with the
 * same options plus the bottom bar. The sandbox banner and cookie
 * banner are mounted by App.tsx and keep their existing behaviour.
 */
export const AppShell: React.FC<AppShellProps> = ({ children, user, authError }) => {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { toastMessage, toastVariant } = useToast();

  const handleOpenNewRuleModal = () => {
    navigate('/rules?create=1');
  };

  return (
    <div className="flex h-[calc(100dvh-var(--pg-env-banner-height,0px))] w-full overflow-hidden bg-[var(--white)] text-[var(--ink)] antialiased relative font-sans">
      <a
        href="#pg-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:px-4 focus:py-2.5 focus:rounded-[14px] focus:bg-[var(--blue)] focus:text-white focus:font-bold"
      >
        Skip to content
      </a>

      {/* Workspace sidebar (desktop) */}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
      />

      {/* Mobile drawer: same options as the sidebar */}
      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        user={(user as User | null) ?? null}
      />

      {/* Main viewport: header + page */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative z-10">
        <Header
          onOpenNewRuleModal={handleOpenNewRuleModal}
          onMenuClick={() => setDrawerOpen(true)}
        />

        <main
          id="pg-main-content"
          tabIndex={-1}
          className="pg-app-scroll flex-1 overflow-y-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8 lg:py-10 max-w-7xl w-full mx-auto outline-none"
        >
          {authError && (
            <div className="mb-4 p-4 rounded-[22px] bg-[var(--amber-tint)] text-base font-medium text-[var(--ink)] flex items-center gap-2" role="status">
              <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Connection hiccup — some data may be stale. You are still signed in.</span>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Phone bottom bar (< 1024px) */}
      <MobileBottomNav />

      {/* Toast alert notification */}
      <div aria-live={toastVariant === 'error' ? 'assertive' : 'polite'} aria-atomic="true">
        {toastMessage && (
          <div
            role={toastVariant === 'error' ? 'alert' : 'status'}
            className={`toast ${toastVariant === 'error' ? 'toast-error' : 'toast-success'} fixed bottom-[calc(88px+env(safe-area-inset-bottom,0px))] lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-[60] animate-fade-in`}
          >
            {toastVariant === 'error'
              ? <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              : <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />}
            <span className="min-w-0">{toastMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
};
