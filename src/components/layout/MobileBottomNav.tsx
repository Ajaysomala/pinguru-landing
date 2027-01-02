import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
  Share2,
  Users,
  BarChart3,
  LifeBuoy,
} from 'lucide-react';

/**
 * Phone bottom bar (restored tabs, clear flat light theme): Home,
 * Rules, Connect, Contacts, Stats, Support. Plan & Billing, Settings,
 * Profile and Log out stay reachable from the drawer (menu button)
 * and the profile menu. Safe-area padding lives in responsive.css
 * (.pg-mobile-nav-inner).
 */
export const MobileBottomNav: React.FC = () => {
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
        className="pg-mobile-nav-inner grid grid-cols-6 items-stretch px-2 pt-2"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 min-h-[56px] min-w-[44px] px-1 py-1.5 rounded-[14px] select-none ${
                  isActive
                    ? 'bg-[var(--blue-tint)] text-[var(--blue-dark)]'
                    : 'text-[var(--ink-soft)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="w-[22px] h-[22px]" aria-hidden="true" />
                  <span className={`text-[13px] leading-tight ${isActive ? 'font-bold' : 'font-semibold'}`}>
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
