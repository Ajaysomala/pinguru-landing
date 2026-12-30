import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
  Share2,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Instagram,
  CreditCard,
  Users,
  LifeBuoy
} from 'lucide-react';
import { useAuth } from '../../App';
import { BrandLogo } from '../ui/BrandLogo';

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed = false,
  onToggleCollapse = () => {}
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Automations', path: '/rules', icon: Zap },
    { label: 'Connect Instagram', path: '/connect', icon: Share2 },
    { label: 'Analytics', path: '/analytics', icon: BarChart3 },
    { label: 'Contacts', path: '/contacts', icon: Users },
    { label: 'Plan & Billing', path: '/billing', icon: CreditCard },
    { label: 'Settings', path: '/settings', icon: Settings },
    { label: 'Support', path: '/support', icon: LifeBuoy },
  ];

  const planLabel = `${(user?.plan || 'free').charAt(0).toUpperCase()}${(user?.plan || 'free').slice(1)} plan`;

  return (
    <aside
      aria-label="Workspace"
      className={`hidden lg:flex ${
        collapsed ? 'w-20' : 'w-64'
      } transition-all duration-300 ease-in-out border-r border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-[18px] backdrop-saturate-150 flex-col shrink-0 select-none z-40 relative h-full`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 border-b border-[var(--glass-border)] flex items-center justify-between gap-2">
        <BrandLogo to="/dashboard" size="md" showWordmark={!collapsed} className={collapsed ? 'mx-auto' : ''} />
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full border border-transparent text-[var(--text-2)] hover:text-[var(--text-1)] hover:border-[var(--glass-border)] hover:bg-[var(--glass-bg)] transition-colors cursor-pointer shrink-0"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" aria-hidden="true" /> : <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Main navigation" className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || (item.path === '/rules' && location.pathname.startsWith('/rules'));
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={`relative w-full flex items-center min-h-[48px] ${
                collapsed ? 'justify-center px-0' : 'px-3.5'
              } py-2.5 rounded-2xl text-sm font-semibold tracking-tight transition-all duration-200 cursor-pointer border ${
                isActive
                  ? 'bg-gradient-to-r from-violet-600/30 via-pink-500/15 to-cyan-500/15 border-violet-400/50 text-[var(--text-1)] shadow-[0_0_28px_rgba(124,58,237,0.35),inset_0_1px_0_rgba(255,255,255,0.14)]'
                  : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)] border-transparent'
              }`}
              title={collapsed ? item.label : undefined}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full bg-gradient-to-b from-violet-500 via-pink-500 to-cyan-400 shadow-[0_0_12px_rgba(236,72,153,0.7)]" aria-hidden="true" />
              )}
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-violet-600 dark:text-cyan-300' : 'text-[var(--text-3)]'}`} aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Footer: Instagram status + plan */}
      <div className="p-3 border-t border-[var(--glass-border)] space-y-3">
        {!collapsed ? (
          <>
            <button
              type="button"
              onClick={() => navigate('/connect')}
              className="glass glass-hover w-full text-left p-3.5 !rounded-2xl space-y-1.5 cursor-pointer"
              aria-label={user?.instagram_connected ? `Instagram connected as @${user.instagram_username || 'connected'}. Open connection settings` : 'Connect your Instagram account'}
            >
              <span className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-1.5 min-w-0">
                  <Instagram className="w-4 h-4 text-pink-500 shrink-0" aria-hidden="true" />
                  <span className="font-mono text-[var(--text-1)] font-bold truncate">
                    {user?.instagram_connected ? `@${user.instagram_username || 'connected'}` : 'Not connected'}
                  </span>
                </span>
                {user?.instagram_connected ? (
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)] shrink-0" aria-hidden="true" />
                ) : (
                  <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-400/15 px-2 py-0.5 rounded-full border border-amber-400/40 shrink-0">Connect</span>
                )}
              </span>
              <span className="block text-xs text-[var(--text-2)] leading-snug">
                {user?.instagram_connected ? 'Instagram is connected and ready.' : 'Connect Instagram to start auto-DMs.'}
              </span>
            </button>

            <div className="px-1 flex items-center justify-between gap-2">
              <span className="chip chip-active !min-h-[30px] !px-3 !text-xs capitalize">{planLabel}</span>
              <button
                type="button"
                onClick={() => navigate('/billing')}
                className="min-h-[40px] px-2 text-sm text-violet-700 dark:text-cyan-300 hover:underline font-bold transition-colors cursor-pointer"
              >
                Upgrade
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/connect')}
            className="glass w-11 h-11 mx-auto !rounded-2xl flex items-center justify-center cursor-pointer hover:border-pink-400/60"
            title={user?.instagram_connected ? `@${user.instagram_username || 'connected'}` : 'Connect Instagram'}
            aria-label={user?.instagram_connected ? 'Instagram connected. Open connection settings' : 'Connect Instagram'}
          >
            <Instagram className="w-5 h-5 text-pink-500" aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
};
