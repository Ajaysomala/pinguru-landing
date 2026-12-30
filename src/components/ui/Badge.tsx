import React from 'react';
import { classNames } from '../../lib/utils';

type BadgeVariant = 'green' | 'red' | 'amber' | 'indigo' | 'gray';

interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

/* Translucent tint + theme-aware text so badges read on glass in both themes. */
const variantClasses: Record<BadgeVariant, string> = {
  green:  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40',
  red:    'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/40',
  amber:  'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/40',
  indigo: 'bg-violet-500/15 text-violet-800 dark:text-violet-200 border border-violet-500/40',
  gray:   'bg-[var(--glass-bg)] text-[var(--text-2)] border border-[var(--glass-border)]',
};

const dotColors: Record<BadgeVariant, string> = {
  green:  'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]',
  red:    'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]',
  amber:  'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]',
  indigo: 'bg-violet-400 shadow-[0_0_8px_rgba(139,92,246,0.8)]',
  gray:   'bg-slate-400',
};

export const Badge: React.FC<BadgeProps> = ({ variant = 'gray', dot = false, children, className }) => (
  <span className={classNames(
    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold backdrop-blur-md',
    variantClasses[variant], className,
  )}>
    {dot && <span className={classNames('w-1.5 h-1.5 rounded-full animate-pulse shrink-0', dotColors[variant])} aria-hidden="true" />}
    {children}
  </span>
);
