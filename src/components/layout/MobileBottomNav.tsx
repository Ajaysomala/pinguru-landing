import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  Zap,
  Users,
  CreditCard,
} from 'lucide-react';

/**
 * Phone bottom bar: Home, Automations, People, Plan.
 * Results, Instagram, Settings and Support stay reachable from the
 * profile menu in the top bar. Safe-area padding lives in
 * responsive.css (.pg-mobile-nav-inner).
 */
export const MobileBottomNav: React.FC = () => {
  const tabs = [
    { label: 'Home', path: '/dashboard', icon: Home },
    { label: 'Automations', path: '/rules', icon: Zap },
    { label: 'People', path: '/contacts', icon: Users },
    { label: 'Plan', path: '/billing', icon: CreditCard },
  ];

  return (
    <div className="pg-mobile-nav fixed z-40 lg:hidden">
      <nav
        aria-label="Primary"
        className="pg-mobile-nav-inner grid grid-cols-4 items-stretch px-2 pt-2"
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
                  <span className={`text-[15px] leading-tight ${isActive ? 'font-bold' : 'font-semibold'}`}>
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
