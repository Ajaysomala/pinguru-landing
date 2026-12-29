import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
  Share2,
  Users,
  BarChart3,
  LifeBuoy
} from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Contacts and Support must be reachable on mobile (audit: they were in
  // neither this nav nor the avatar menu). Settings/Billing stay in the
  // avatar menu.
  const tabs = [
    { label: 'Home', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Rules', path: '/rules', icon: Zap },
    { label: 'Connect', path: '/connect', icon: Share2 },
    { label: 'Contacts', path: '/contacts', icon: Users },
    { label: 'Stats', path: '/analytics', icon: BarChart3 },
    { label: 'Support', path: '/support', icon: LifeBuoy },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 dark:bg-[#09090B]/90 backdrop-blur-2xl border-t border-slate-200 dark:border-white/10 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.7)]">
      <nav aria-label="Primary" className="grid grid-cols-6 items-stretch px-1 safe-area-inset-bottom">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.path || (tab.path === '/rules' && location.pathname.startsWith('/rules'));
          return (
            <button
              key={tab.path}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => navigate(tab.path)}
              className="flex flex-col items-center justify-center min-h-[56px] min-w-[44px] py-1.5 transition-all active:scale-95 relative select-none cursor-pointer"
            >
              {isActive && (
                <span className="absolute top-0 w-8 h-[2.5px] rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 shadow-[0_0_10px_#06B6D4]" />
              )}
              <Icon
                className={`w-5 h-5 transition-transform duration-200 ${
                  isActive ? 'text-indigo-600 dark:text-cyan-400 scale-110' : 'text-slate-500 dark:text-zinc-400'
                }`}
              />
              <span
                className={`text-[10px] mt-1 font-medium tracking-tight ${
                  isActive ? 'text-indigo-700 dark:text-cyan-300 font-bold' : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
