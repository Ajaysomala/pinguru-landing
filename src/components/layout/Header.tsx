import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import {
  Search,
  Plus,
  User,
  LogOut,
  ChevronDown,
  CreditCard,
  Camera,
  BarChart2,
  Users,
  Settings,
  LifeBuoy,
} from 'lucide-react';
import { useAuth } from '../../App';
import { logout } from '../../lib/api';
import { BrandLogo } from '../ui/BrandLogo';
import { useToast } from '../../context/ToastContext';
import { storage } from '../../lib/storage';

interface HeaderProps {
  onOpenNewRuleModal: () => void;
}

const NAV_ITEMS = [
  { label: 'Home', path: '/dashboard' },
  { label: 'Automations', path: '/rules' },
  { label: 'People', path: '/contacts' },
  { label: 'Results', path: '/analytics' },
];

/**
 * App top bar ("clear" design). Desktop shows the main menu here instead
 * of a sidebar; phones use the bottom bar plus this profile menu.
 * Search, Instagram status, plan label and log out keep their existing
 * behaviour.
 */
export const Header: React.FC<HeaderProps> = ({ onOpenNewRuleModal }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [signingOut, setSigningOut] = useState(false);

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => {
    return user?.avatar_url || storage.get('pinguru_user_avatar') || null;
  });
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleAvatarUpdate = () => {
      setAvatarUrl(user?.avatar_url || storage.get('pinguru_user_avatar') || null);
    };
    window.addEventListener('pinguru_avatar_updated', handleAvatarUpdate);
    window.addEventListener('storage', handleAvatarUpdate);
    return () => {
      window.removeEventListener('pinguru_avatar_updated', handleAvatarUpdate);
      window.removeEventListener('storage', handleAvatarUpdate);
    };
  }, [user]);

  // Close dropdown on outside click or escape
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const displayName = user?.display_name || user?.first_name || (user?.email ? user.email.split('@')[0] : 'Creator');
  const initials = (displayName.slice(0, 2) || 'PG').toUpperCase();
  const planLabel = user?.plan ? `${user.plan.charAt(0).toUpperCase()}${user.plan.slice(1)} plan` : 'Free plan';

  const goTo = (path: string) => {
    setShowUserMenu(false);
    navigate(path);
  };

  return (
    <header className="min-h-[72px] px-4 sm:px-6 lg:px-8 border-b border-[var(--line)] bg-[var(--white)] sticky top-0 z-30 flex items-center gap-3 pt-[env(safe-area-inset-top,0px)]">
      {/* Brand + desktop menu */}
      <BrandLogo to="/dashboard" size="md" />
      <nav aria-label="Main" className="pg-shell-nav hidden lg:flex">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `pg-nav-link ${isActive ? 'active' : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Search automations */}
      <form
        className="pg-shell-search flex-1 min-w-0 max-w-sm ml-auto hidden md:block"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const q = searchQuery.trim();
          navigate(q ? `/rules?search=${encodeURIComponent(q)}` : '/rules');
        }}
      >
        <div className="relative">
          <Search className="w-5 h-5 text-[var(--ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <label htmlFor="header-rule-search" className="sr-only">Search automations</label>
          <input
            id="header-rule-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or word…"
            className="input-glass !min-h-[44px] !rounded-[14px] !py-2 !pl-11 !pr-4 !text-base !bg-[var(--grey-tint)] !border-transparent focus:!bg-[var(--white)] focus:!border-[var(--blue)]"
          />
        </div>
      </form>

      {/* Actions + profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto md:ml-0">
        {/* Instagram connection status */}
        <button
          type="button"
          onClick={() => navigate('/connect')}
          className="chip hidden xl:inline-flex"
          aria-label={user?.instagram_connected ? `Instagram connected as @${user.instagram_username || 'connected'}. Open Instagram settings` : 'Connect Instagram'}
        >
          {user?.instagram_connected ? (
            <span className="live-dot" aria-hidden="true" />
          ) : (
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--control)] shrink-0" aria-hidden="true" />
          )}
          <span className="text-[var(--ink)] font-bold">
            {user?.instagram_connected ? `@${user.instagram_username || 'connected'}` : 'Connect Instagram'}
          </span>
        </button>

        {/* New automation */}
        <button
          type="button"
          onClick={onOpenNewRuleModal}
          aria-label="New automation"
          className="neon-btn !min-h-[44px] !px-4"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span className="hidden sm:inline">New automation</span>
        </button>

        {/* Profile menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-label="Profile menu"
            aria-expanded={showUserMenu}
            aria-haspopup="menu"
            className="flex items-center gap-2.5 p-1 pr-2 rounded-[14px] hover:bg-[var(--grey-tint)] transition-colors cursor-pointer min-h-[44px]"
          >
            <span className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-[var(--blue)] shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <span className="text-white text-[15px] font-bold uppercase" aria-hidden="true">
                  {initials}
                </span>
              )}
            </span>
            <span className="hidden 2xl:block text-left leading-tight">
              <span className="block font-bold text-[var(--ink)] truncate max-w-[140px]">{displayName}</span>
              <span className="block text-[15px] text-[var(--ink-soft)] font-semibold">{planLabel}</span>
            </span>
            <ChevronDown className="w-4 h-4 text-[var(--ink-soft)] hidden sm:block" aria-hidden="true" />
          </button>

          {showUserMenu && (
            <div role="menu" className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-32px)] rounded-[22px] bg-[var(--white)] border border-[var(--line)] shadow-modal p-2 z-50 animate-fade-in">
              <div className="px-3 py-3 border-b border-[var(--line)]">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-[var(--ink)] truncate">{displayName}</span>
                  <span className="pg-plan-chip">{planLabel}</span>
                </div>
                <div className="text-[15px] text-[var(--ink-soft)] truncate">{user?.email}</div>
              </div>

              <button type="button" role="menuitem" onClick={() => goTo('/billing')} className="pg-menu-item">
                <CreditCard className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>Plan</span>
              </button>
              <button type="button" role="menuitem" onClick={() => goTo('/connect')} className="pg-menu-item">
                <Camera className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>Instagram</span>
              </button>
              <button type="button" role="menuitem" onClick={() => goTo('/analytics')} className="pg-menu-item">
                <BarChart2 className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>Results</span>
              </button>
              <button type="button" role="menuitem" onClick={() => goTo('/contacts')} className="pg-menu-item">
                <Users className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>People</span>
              </button>
              <button type="button" role="menuitem" onClick={() => goTo('/settings/profile')} className="pg-menu-item">
                <User className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>Profile</span>
              </button>
              <button type="button" role="menuitem" onClick={() => goTo('/settings')} className="pg-menu-item">
                <Settings className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>Settings</span>
              </button>
              <button type="button" role="menuitem" onClick={() => goTo('/support')} className="pg-menu-item">
                <LifeBuoy className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>Support</span>
              </button>

              <div className="pt-1 border-t border-[var(--line)]">
                <button
                  type="button"
                  role="menuitem"
                  disabled={signingOut}
                  onClick={async () => {
                    if (signingOut) return;
                    setSigningOut(true);
                    try { await logout(); }
                    catch (err) { showToast(err instanceof Error ? err.message : 'Log out failed. Please try again.', 'error'); setSigningOut(false); }
                  }}
                  className="pg-menu-item pg-menu-item-danger font-bold"
                >
                  <LogOut className="w-5 h-5" aria-hidden="true" />
                  <span>{signingOut ? 'Logging out…' : 'Log out'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
