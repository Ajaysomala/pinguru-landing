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

export const AppShell: React.FC<AppShellProps> = ({ children, authError }) => {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const { toastMessage, toastVariant } = useToast();

  const handleOpenNewRuleModal = () => {
    navigate('/rules?create=1');
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--color-canvas)] text-[var(--color-text)] antialiased selection:bg-indigo-500/30 selection:text-indigo-200 relative font-sans transition-colors duration-200">
      {/* Atmospheric Ambient Orbs (GPU-accelerated background lighting layer) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        {/* Orb 1 (Top-Left): Indigo Violet */}
        <div className="absolute -top-32 -left-32 w-[520px] h-[520px] bg-gradient-to-br from-indigo-600/30 via-purple-600/20 to-transparent opacity-60 rounded-full blur-[140px] transform-gpu animate-float-slow" />
        {/* Orb 2 (Top-Right): Electric Violet / Purple */}
        <div className="absolute -top-20 -right-20 w-[480px] h-[480px] bg-gradient-to-bl from-violet-600/25 via-purple-600/20 to-transparent opacity-50 rounded-full blur-[130px] transform-gpu animate-pulse-glow" />
        {/* Orb 3 (Bottom-Center): Neon Cyan Glow */}
        <div className="absolute -bottom-32 left-1/3 w-[450px] h-[450px] bg-gradient-to-t from-cyan-500/20 via-indigo-600/15 to-transparent opacity-40 rounded-full blur-[150px] transform-gpu animate-float-gentle" />
      </div>

      {/* Workspace Sidebar (Desktop) */}
      <Sidebar 
        collapsed={collapsed} 
        onToggleCollapse={() => setCollapsed(!collapsed)} 
      />

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative z-10">
        {/* Top Header */}
        <Header onOpenNewRuleModal={handleOpenNewRuleModal} />

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-8 lg:px-12 py-8 lg:py-12 pb-24 lg:pb-12 max-w-7xl w-full mx-auto">
          {authError && (
            <div className="mb-4 p-3.5 bg-amber-500/10 border border-amber-500/40 rounded-2xl text-sm text-amber-800 dark:text-amber-200 flex items-center gap-2" role="status">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Connection hiccup — some data may be stale. You are still signed in.</span>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (< 768px) */}
      <MobileBottomNav />

      {/* Toast Alert Notification */}
      <div aria-live={toastVariant === 'error' ? 'assertive' : 'polite'} aria-atomic="true">
        {toastMessage && (
          <div
            role={toastVariant === 'error' ? 'alert' : 'status'}
            className={`fixed bottom-20 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-[60] backdrop-blur-xl border text-sm px-4 py-3 rounded-2xl shadow-[0_12px_36px_-4px_rgba(0,0,0,0.8)] flex items-center gap-2.5 animate-in font-medium ${
              toastVariant === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/95 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-100'
                : 'bg-white/95 dark:bg-[#121218]/95 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white'
            }`}
          >
            {toastVariant === 'error'
              ? <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              : <CheckCircle2 className="w-4 h-4 text-cyan-700 dark:text-cyan-400 shrink-0" />}
            <span className="min-w-0">{toastMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
};
