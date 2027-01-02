import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Zap,
  Camera,
  BarChart2,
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

/**
 * Kept for compatibility, but the clear design uses a desktop top bar
 * (Header.tsx) instead of a sidebar, so AppShell no longer renders this.
 * Labels and colours follow the same clear system if it is reused.
 */
export const Sidebar: React.FC<SidebarProps> = ({
  collapsed = false,
  onToggleCollapse = () => {}
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const navItems = [
    { label: 'Home', path: '/dashboard', icon: Home },
    { label: 'Automations', path: '/rules', icon: Zap },
    { label: 'Instagram', path: '/connect', icon: Camera },
    { label: 'Results', path: '/analytics', icon: BarChart2 },
    { label: 'People', path: '/contacts', icon: Users },
    { label: 'Plan', path: '/billing', icon: CreditCard },
    { label: 'Settings', path: '/settings', icon: Settings },
    { label: 'Support', path: '/support', icon: LifeBuoy },
  ];

  const planLabel = `${(user?.plan || 'free').charAt(0).toUpperCase()}${(user?.plan || 'free').slice(1)} plan`;

  return (
    <aside
      aria-label="Workspace"
      className={`hidden lg:flex ${
        collapsed ? 'w-20' : 'w-64'
      } transition-[width] duration-[250ms] border-r border-[var(--line)] bg-[var(--white)] flex-col shrink-0 select-none z-40 relative h-full`}
    >
      <div className="min-h-[72px] px-4 border-b border-[var(--line)] flex items-center justify-between gap-2">
        <BrandLogo to="/dashboard" size="md" showWordmark={!collapsed} className={collapsed ? 'mx-auto' : ''} />
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[14px] text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--grey-tint)] transition-colors cursor-pointer shrink-0"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" aria-hidden="true" /> : <ChevronLeft className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>

      <nav aria-label="Main navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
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
              className={`w-full flex items-center min-h-[48px] ${
                collapsed ? 'justify-center px-0' : 'px-3.5'
              } py-2.5 rounded-[14px] text-base font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--blue-tint)] text-[var(--blue-dark)]'
                  : 'text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--grey-tint)]'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-[var(--blue)]' : 'text-[var(--ink-soft)]'}`} aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--line)] space-y-3">
        {!collapsed ? (
          <>
            <button
              type="button"
              onClick={() => navigate('/connect')}
              className="w-full text-left p-4 rounded-[22px] bg-[var(--grey-tint)] hover:bg-[var(--blue-tint)] transition-colors space-y-1.5 cursor-pointer"
              aria-label={user?.instagram_connected ? `Instagram connected as @${user.instagram_username || 'connected'}. Open Instagram settings` : 'Connect your Instagram account'}
            >
              <span className="flex items-center justify-between gap-2 text-base">
                <span className="flex items-center gap-1.5 min-w-0">
                  <Instagram className="w-5 h-5 text-[var(--blue)] shrink-0" aria-hidden="true" />
                  <span className="text-[var(--ink)] font-bold truncate">
                    {user?.instagram_connected ? `@${user.instagram_username || 'connected'}` : 'Not connected'}
                  </span>
                </span>
                {user?.instagram_connected ? (
                  <span className="live-dot" aria-hidden="true" />
                ) : (
                  <span className="text-[15px] font-bold text-[var(--amber-text)] bg-[var(--amber-tint)] px-2.5 py-0.5 rounded-full shrink-0">Connect</span>
                )}
              </span>
              <span className="block text-[15px] text-[var(--ink-soft)] leading-snug">
                {user?.instagram_connected ? 'Instagram is connected and ready.' : 'Connect Instagram to start auto-DMs.'}
              </span>
            </button>

            <div className="px-1 flex items-center justify-between gap-2">
              <span className="pg-plan-chip">{planLabel}</span>
              <button
                type="button"
                onClick={() => navigate('/billing')}
                className="min-h-[44px] px-2 text-base text-[var(--blue)] hover:text-[var(--blue-dark)] hover:underline font-bold transition-colors cursor-pointer"
              >
                Upgrade
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/connect')}
            className="w-11 h-11 mx-auto rounded-[14px] bg-[var(--grey-tint)] hover:bg-[var(--blue-tint)] transition-colors flex items-center justify-center cursor-pointer"
            title={user?.instagram_connected ? `@${user.instagram_username || 'connected'}` : 'Connect Instagram'}
            aria-label={user?.instagram_connected ? 'Instagram connected. Open Instagram settings' : 'Connect Instagram'}
          >
            <Instagram className="w-5 h-5 text-[var(--blue)]" aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
};
