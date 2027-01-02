import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, CircleHelp, Search, Camera, Zap, CreditCard, Settings, User, LogOut, ChevronDown, BarChart2, Users, LifeBuoy } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { useAuth } from '../../App';
import { logout } from '../../lib/api';
import { storage } from '../../lib/storage';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
}

const QUICK_LINKS = [
  { label: 'Connect Instagram', href: '/connect', icon: Camera, keywords: 'instagram connect oauth' },
  { label: 'Automations', href: '/rules', icon: Zap, keywords: 'automations word dm rules' },
  { label: 'Plan & Billing', href: '/billing', icon: CreditCard, keywords: 'plan billing upgrade razorpay' },
  { label: 'Settings', href: '/settings', icon: Settings, keywords: 'profile account privacy delete' },
  { label: 'Support', href: '/support', icon: CircleHelp, keywords: 'help support faq' },
];

/**
 * Legacy top bar kept for compatibility; the app shell uses Sidebar +
 * Header (desktop) and MobileDrawer + MobileBottomNav (phones).
 * Labels match the restored sidebar so the two never disagree if
 * this is mounted again.
 */
export const TopBar: React.FC<TopBarProps> = ({ onMenuClick, title }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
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

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_LINKS.slice(0, 4);
    return QUICK_LINKS.filter(
      (item) => item.label.toLowerCase().includes(q) || item.keywords.includes(q),
    );
  }, [query]);

  const go = (href: string) => {
    setQuery('');
    setOpen(false);
    navigate(href);
  };

  const goTo = (path: string) => {
    setShowUserMenu(false);
    navigate(path);
  };

  const displayName = user?.display_name || user?.first_name || (user?.email ? user.email.split('@')[0] : 'Creator');
  const initials = (displayName.slice(0, 2) || 'PG').toUpperCase();
  const planLabel = user?.plan ? `${user.plan.charAt(0).toUpperCase()}${user.plan.slice(1)} plan` : 'Free plan';

  return (
    <header className="pg-topbar px-4 sm:px-6 min-h-[72px] flex items-center justify-between gap-4">
      <div className="pg-topbar-left flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="pg-topbar-icon-btn pg-topbar-menu-btn"
          aria-label="Open menu"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <BrandLogo to="/dashboard" size="sm" className="pg-topbar-brand-sm" />
        <BrandLogo to="/dashboard" size="md" className="pg-topbar-brand-md" />
        {title && <span className="pg-topbar-page-title !text-[var(--ink)] font-bold">{title}</span>}
      </div>

      <div className="pg-topbar-search-wrap flex-1 max-w-md mx-2">
        <label className="pg-topbar-search relative" htmlFor="pg-global-search">
          <Search size={18} className="pg-topbar-search-icon" aria-hidden="true" />
          <input
            id="pg-global-search"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            placeholder="Search pages…"
            aria-label="Search pages"
            autoComplete="off"
            className="w-full min-w-0"
          />
        </label>
        {open && (
          <div className="pg-topbar-search-results" role="listbox">
            {results.length === 0 ? (
              <p className="pg-topbar-search-empty">No matching pages. Try “automations” or “plan”.</p>
            ) : (
              results.map(({ label, href, icon: Icon }) => (
                <button
                  key={href}
                  type="button"
                  className="pg-topbar-search-item"
                  onMouseDown={() => go(href)}
                >
                  <Icon size={18} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <div className="pg-topbar-right flex items-center gap-3">
        <Link to="/support" className="pg-topbar-icon-btn" aria-label="Open support">
          <CircleHelp size={20} aria-hidden="true" />
        </Link>

        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-label="Profile menu"
            aria-expanded={showUserMenu}
            aria-haspopup="menu"
            className="flex items-center gap-2 cursor-pointer min-h-[44px] rounded-[14px] px-1 hover:bg-[var(--grey-tint)] transition-colors"
          >
            <span className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center bg-[var(--blue)] shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-white text-[15px] font-bold uppercase" aria-hidden="true">
                  {initials}
                </span>
              )}
            </span>
            <ChevronDown size={16} className="text-[var(--ink-soft)] hidden sm:block" aria-hidden="true" />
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
                <span>Plan &amp; Billing</span>
              </button>
              <button type="button" role="menuitem" onClick={() => goTo('/connect')} className="pg-menu-item">
                <Camera className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>Connect Instagram</span>
              </button>
              <button type="button" role="menuitem" onClick={() => goTo('/analytics')} className="pg-menu-item">
                <BarChart2 className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>Analytics</span>
              </button>
              <button type="button" role="menuitem" onClick={() => goTo('/contacts')} className="pg-menu-item">
                <Users className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
                <span>Contacts</span>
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
                  onClick={() => { void logout().catch(() => window.alert('Log out failed. Please check your connection and try again.')); }}
                  className="pg-menu-item pg-menu-item-danger font-bold"
                >
                  <LogOut className="w-5 h-5" aria-hidden="true" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
