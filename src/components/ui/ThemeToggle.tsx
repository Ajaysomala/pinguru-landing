import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', showLabel = false }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`theme-toggle-btn group relative inline-flex items-center justify-center gap-2 min-w-[44px] min-h-[44px] px-2.5 rounded-full cursor-pointer select-none border border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-md text-[var(--text-2)] hover:text-[var(--text-1)] hover:border-violet-400/60 hover:shadow-[0_0_20px_rgba(124,58,237,0.35)] transition-all duration-200 ${className}`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      aria-pressed={!isDark}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {isDark ? (
        <Sun className="w-[18px] h-[18px] text-amber-300 group-hover:rotate-45 transition-transform duration-300" aria-hidden="true" />
      ) : (
        <Moon className="w-[18px] h-[18px] text-violet-700 group-hover:-rotate-12 transition-transform duration-300" aria-hidden="true" />
      )}
      {showLabel && (
        <span className="text-xs font-bold tracking-tight">
          {isDark ? 'Light' : 'Dark'}
        </span>
      )}
    </button>
  );
};
