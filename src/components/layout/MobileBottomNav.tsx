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
    <div className="pg-mobile-nav fixed z-40 lg:hidden">
      <nav
        aria-label="Primary"
        className="glass-strong !rounded-full grid grid-cols-6 items-stretch px-1.5 py-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.path || (tab.path === '/rules' && location.pathname.startsWith('/rules'));
          return (
            <button
              key={tab.path}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center justify-center min-h-[54px] min-w-[44px] py-1 rounded-full transition-all active:scale-95 relative select-none cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-br from-violet-600/90 via-pink-500/85 to-cyan-500/85 text-white shadow-[0_8px_24px_rgba(124,58,237,0.45)]'
                  : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
              }`}
            >
              <Icon className={`w-5 h-5 transition-transform duration-200 ${isActive ? 'scale-110' : ''}`} aria-hidden="true" />
              <span className={`text-[10px] mt-0.5 tracking-tight ${isActive ? 'font-extrabold text-white' : 'font-semibold'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
