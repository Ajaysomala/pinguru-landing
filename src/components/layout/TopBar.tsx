import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, CircleHelp, Search, Camera, Zap, CreditCard, Settings, User, LogOut, ChevronDown, Sparkles, Share2 } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { useAuth } from '../../App';
import { logout } from '../../lib/api';
import { ThemeToggle } from '../ui/ThemeToggle';
import { storage } from '../../lib/storage';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
}

const QUICK_LINKS = [
  { label: 'Connect Instagram', href: '/connect', icon: Camera, keywords: 'instagram connect oauth' },
  { label: 'Automation Rules', href: '/rules', icon: Zap, keywords: 'rules automation dm' },
  { label: 'Billing & Plans', href: '/billing', icon: CreditCard, keywords: 'billing plans upgrade razorpay' },
  { label: 'Settings', href: '/settings', icon: Settings, keywords: 'profile account privacy delete' },
  { label: 'Support', href: '/support', icon: CircleHelp, keywords: 'help support faq' },
];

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
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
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

  const displayName = user?.display_name || user?.first_name || (user?.email ? user.email.split('@')[0] : 'Creator');
  const initials = (displayName.slice(0, 2) || 'PG').toUpperCase();
  const planLabel = user?.plan ? `${user.plan.charAt(0).toUpperCase()}${user.plan.slice(1)} Tier` : 'Free Tier';

  return (
    <header className="pg-topbar px-4 sm:px-6 min-h-16 flex items-center justify-between gap-4">
      <div className="pg-topbar-left flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="pg-topbar-icon-btn pg-topbar-menu-btn"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <BrandLogo to="/dashboard" size="sm" className="pg-topbar-brand-sm" />
        <BrandLogo to="/dashboard" size="md" className="pg-topbar-brand-md" />
        {title && <span className="pg-topbar-page-title !text-[var(--text-1)] font-bold text-sm tracking-tight">{title}</span>}
      </div>

      <div className="pg-topbar-search-wrap flex-1 max-w-md mx-2">
        <label className="pg-topbar-search relative block" htmlFor="pg-global-search">
          <Search size={16} className="pg-topbar-search-icon" aria-hidden="true" />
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
              <p className="pg-topbar-search-empty">No matching pages. Try “rules” or “billing”.</p>
            ) : (
              results.map(({ label, href, icon: Icon }) => (
                <button
                  key={href}
                  type="button"
                  className="pg-topbar-search-item"
                  onMouseDown={() => go(href)}
                >
                  <Icon size={16} className="text-violet-500 dark:text-cyan-300 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <div className="pg-topbar-right flex items-center gap-3">
        {/* Dark / Light Theme Toggle */}
        <ThemeToggle />

        <Link to="/support" className="pg-topbar-icon-btn" aria-label="Open support">
          <CircleHelp size={19} />
        </Link>

        {/* User Profile Photo Avatar Dropdown Button */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-label="User account menu"
            aria-expanded={showUserMenu}
            className="flex items-center gap-2 cursor-pointer min-h-[44px] rounded-full px-1 border border-transparent hover:border-[var(--glass-border)] hover:bg-[var(--glass-bg)] transition-all"
          >
            <div className="w-10 h-10 rounded-full border-2 border-violet-400/50 hover:border-pink-400 transition-all cursor-pointer overflow-hidden flex items-center justify-center bg-[var(--glass-bg)] shrink-0 shadow-[0_0_16px_rgba(124,58,237,0.35)]">
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-tr from-violet-600 via-pink-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold uppercase tracking-tight">
                  {initials}
                </div>
              )}
            </div>
            <ChevronDown size={14} className="text-[var(--text-3)] hidden sm:block" aria-hidden="true" />
          </button>

          {showUserMenu && (
            <div className="glass-strong absolute right-0 mt-3 w-64 !rounded-3xl p-2 z-50 animate-scale-in space-y-1">
              <div className="px-3.5 py-3 border-b border-[var(--glass-border)]">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-bold text-[var(--text-1)] truncate">{displayName}</span>
                  <span className="chip chip-active !min-h-[26px] !px-2.5 !text-[11px]">
                    <Sparkles className="w-2.5 h-2.5" />
                    {planLabel}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-2)] truncate">{user?.email}</div>
              </div>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  navigate('/settings/profile');
                }}
                className="w-full text-left px-3 min-h-[44px] py-2.5 rounded-2xl text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <User className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                <span>Profile</span>
              </button>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  navigate('/connect');
                }}
                className="w-full text-left px-3 min-h-[44px] py-2.5 rounded-2xl text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <Share2 className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
                <span>Connect Instagram</span>
              </button>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  navigate('/billing');
                }}
                className="w-full text-left px-3 min-h-[44px] py-2.5 rounded-2xl text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <Zap className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                <span>Plan Status ({planLabel})</span>
              </button>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  navigate('/settings');
                }}
                className="w-full text-left px-3 min-h-[44px] py-2.5 rounded-2xl text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <Settings className="w-4 h-4 text-violet-500 dark:text-violet-400" />
                <span>Settings</span>
              </button>

              <div className="pt-1 border-t border-[var(--glass-border)]">
                <button
                  onClick={() => { void logout().catch(() => window.alert('Sign out failed. Please check your connection and try again.')); }}
                  className="w-full text-left px-3 min-h-[44px] py-2.5 rounded-2xl text-sm font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 flex items-center gap-2.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
