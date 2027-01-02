import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Zap, Share2, BarChart3, CreditCard, Settings, LogOut, X, LifeBuoy, Users, User as UserIcon, FlaskConical } from 'lucide-react';
import { logout } from '../../lib/api';
import { getInitial, getDisplayName, toTitleCase } from '../../lib/utils';
import type { User } from '../../lib/types';
import { BrandLogo } from '../ui/BrandLogo';

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
}

/* Same options and order as the desktop sidebar. */
const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Automations', href: '/rules', icon: Zap },
  { label: 'Connect Instagram', href: '/connect', icon: Share2 },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
  { label: 'Contacts', href: '/contacts', icon: Users },
  { label: 'Plan & Billing', href: '/billing', icon: CreditCard },
  { label: 'Settings', href: '/settings', icon: Settings },
  { label: 'Support', href: '/support', icon: LifeBuoy },
];

export const MobileDrawer: React.FC<MobileDrawerProps> = ({ open, onClose, user }) => {
  const displayName = getDisplayName(user);
  const initial = getInitial(displayName);
  const plan = toTitleCase(user?.plan || 'free');
  const firstLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const timeout = window.setTimeout(() => firstLinkRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <>
      {open && <div className="drawer-overlay open" onClick={onClose} aria-hidden="true" />}
      <aside
        className={`sidebar-mobile ${open ? 'open' : ''}`}
        aria-label="Mobile navigation"
        aria-hidden={!open}
        role="dialog"
        aria-modal="true"
      >
        <div className="sidebar-mobile-head">
          <BrandLogo to="/dashboard" size="md" onClick={onClose} />
          <button type="button" onClick={onClose} className="sidebar-mobile-close" aria-label="Close navigation">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map(({ label, href, icon: Icon }, index) => (
            <NavLink
              key={href}
              ref={index === 0 ? firstLinkRef : undefined}
              to={href}
              onClick={onClose}
              className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={20} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {__PG_NON_PRODUCTION_BUILD__ && (
            <NavLink
              to="/sandbox-tools"
              onClick={onClose}
              className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
            >
              <FlaskConical size={20} aria-hidden="true" />
              Sandbox tools
            </NavLink>
          )}
          <NavLink
            to="/settings/profile"
            onClick={onClose}
            className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
          >
            <UserIcon size={20} aria-hidden="true" />
            Profile
          </NavLink>
          <div className="sidebar-user sidebar-user-mobile">
            <div className="sidebar-avatar" aria-hidden="true">{initial}</div>
            <div className="sidebar-user-info">
              <p className="sidebar-user-name">{displayName}</p>
              <p className="sidebar-user-plan"><span className="pg-plan-chip">{plan} plan</span></p>
            </div>
          </div>
          <button type="button" onClick={() => { void logout().catch(() => window.alert('Log out failed. Please check your connection and try again.')); }} className="sidebar-nav-item !text-[var(--error)]" aria-label="Log out">
            <LogOut size={20} aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>
    </>
  );
};
