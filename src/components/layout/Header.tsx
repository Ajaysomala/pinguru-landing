import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Sparkles, 
  Search, 
  Plus, 
  User, 
  LogOut, 
  ChevronDown, 
  Zap,
  Share2,
  Settings
} from 'lucide-react';
import { useAuth } from '../../App';
import { logout } from '../../lib/api';
import { ThemeToggle } from '../ui/ThemeToggle';
import { useToast } from '../../context/ToastContext';
import { storage } from '../../lib/storage';

interface HeaderProps {
  onOpenNewRuleModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenNewRuleModal }) => {
  const navigate = useNavigate();
  const location = useLocation();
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

  const getPageTitle = (pathname: string) => {
    if (pathname.startsWith('/rules') || pathname.startsWith('/automations')) return 'Automations';
    if (pathname.startsWith('/connect')) return 'Connect Instagram';
    if (pathname.startsWith('/analytics')) return 'Analytics';
    if (pathname.startsWith('/settings')) return 'Settings';
    if (pathname.startsWith('/billing')) return 'Plan & Billing';
    if (pathname.startsWith('/contacts')) return 'Contacts';
    return 'Dashboard';
  };

  const displayName = user?.display_name || user?.first_name || (user?.email ? user.email.split('@')[0] : 'Creator');
  const initials = (displayName.slice(0, 2) || 'PG').toUpperCase();
  const planLabel = user?.plan ? `${user.plan.charAt(0).toUpperCase()}${user.plan.slice(1)} Tier` : 'Free Tier';

  return (
    <header className="min-h-16 px-4 sm:px-8 lg:px-12 border-b border-[var(--glass-border)] bg-[var(--glass-bg-strong)] backdrop-blur-[20px] backdrop-saturate-150 sticky top-0 z-30 flex items-center justify-between gap-3 shadow-[0_12px_32px_rgba(2,4,20,0.22)] pt-[env(safe-area-inset-top,0px)]">
      {/* Zone 1: Brand & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          aria-label="PinGuru dashboard"
          onClick={() => navigate('/dashboard')}
          className="lg:hidden flex items-center gap-2 cursor-pointer shrink-0 min-h-[44px]"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 via-pink-500 to-cyan-500 flex items-center justify-center text-white shadow-[0_6px_20px_rgba(124,58,237,0.45)]">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-extrabold text-sm tracking-tight gradient-text sm:inline-block hidden">
            PinGuru
          </span>
        </button>

        <div className="hidden lg:flex items-center gap-2 text-xs sm:text-sm min-w-0">
          <span className="text-[var(--text-2)] font-medium">Workspace</span>
          <span className="text-[var(--text-3)]" aria-hidden="true">/</span>
          <span className="font-bold text-[var(--text-1)] tracking-tight truncate">
            {getPageTitle(location.pathname)}
          </span>
        </div>
      </div>

      {/* Zone 2: Search & Live Status */}
      <form
        className="flex-1 max-w-md mx-2 hidden sm:block"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const q = searchQuery.trim();
          navigate(q ? `/rules?search=${encodeURIComponent(q)}` : '/rules');
        }}
      >
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-3)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <label htmlFor="header-rule-search" className="sr-only">Search automation rules</label>
          <input
            id="header-rule-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search automations by name or keyword…"
            className="input-glass !min-h-[44px] !rounded-full !py-2 !pl-10 !pr-4 !text-base"
          />
        </div>
      </form>

      {/* Zone 3: Actions & Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Connection status tag */}
        <button
          type="button"
          onClick={() => navigate('/connect')}
          className="chip hidden lg:inline-flex !min-h-[40px] !text-xs"
        >
          <span className={`w-2 h-2 rounded-full ${user?.instagram_connected ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)] animate-pulse' : 'bg-amber-400'}`} />
          <span className="font-mono text-[var(--text-1)] font-bold">
            {user?.instagram_connected ? `@${user.instagram_username || 'connected'}` : 'Connect IG'}
          </span>
        </button>

        {/* Dark / Light Theme Toggle */}
        <ThemeToggle />

        {/* Create Rule CTA */}
        <button
          onClick={onOpenNewRuleModal}
          className="neon-btn !min-h-[44px] !px-4 !text-sm"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span className="hidden sm:inline">New automation</span>
        </button>

        {/* User Profile Photo Avatar Dropdown Button */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-label="User account menu"
            aria-expanded={showUserMenu}
            className="flex items-center gap-2.5 p-1 pr-2 rounded-full border border-transparent hover:border-[var(--glass-border)] hover:bg-[var(--glass-bg)] transition-all cursor-pointer min-h-[44px]"
          >
            <div className="w-10 h-10 rounded-full border-2 border-violet-400/50 hover:border-pink-400 transition-all cursor-pointer overflow-hidden flex items-center justify-center bg-[var(--glass-bg)] relative group shrink-0 shadow-[0_0_16px_rgba(124,58,237,0.35)]">
              {avatarUrl ? (
                <img 
                  src={avatarUrl} 
                  alt={displayName} 
                  className="w-full h-full object-cover rounded-full" 
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-tr from-violet-600 via-pink-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold uppercase tracking-tight">
                  {initials}
                </div>
              )}
            </div>

            <div className="hidden xl:block text-left text-xs leading-tight">
              <div className="font-bold text-[var(--text-1)] truncate max-w-[120px]">{displayName}</div>
              <div className="text-[11px] text-violet-700 dark:text-cyan-300 font-mono font-bold">{planLabel}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-3)] hidden xl:block" aria-hidden="true" />
          </button>

          {/* User Dropdown */}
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

              <button
                onClick={() => { setShowUserMenu(false); navigate('/contacts'); }}
                className="w-full text-left px-3 min-h-[44px] py-2.5 rounded-2xl text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <User className="w-4 h-4 text-cyan-700 dark:text-cyan-400" />
                <span>Contacts</span>
              </button>

              <button
                onClick={() => { setShowUserMenu(false); navigate('/support'); }}
                className="w-full text-left px-3 min-h-[44px] py-2.5 rounded-2xl text-sm font-semibold text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)] flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <Settings className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                <span>Support</span>
              </button>

              <div className="pt-1 border-t border-[var(--glass-border)]">
                <button
                  disabled={signingOut}
                  onClick={async () => {
                    if (signingOut) return;
                    setSigningOut(true);
                    try { await logout(); }
                    catch (err) { showToast(err instanceof Error ? err.message : 'Sign out failed. Please try again.', 'error'); setSigningOut(false); }
                  }}
                  className="w-full text-left px-3 min-h-[44px] py-2.5 rounded-2xl text-sm font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 flex items-center gap-2.5 cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-wait"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{signingOut ? 'Signing out…' : 'Sign Out'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
