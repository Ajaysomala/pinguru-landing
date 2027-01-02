import React from 'react';
import { classNames } from '../../lib/utils';

type BadgeVariant = 'green' | 'red' | 'amber' | 'indigo' | 'gray';

interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

/* Flat tint + readable text. Words always carry the meaning, not colour alone. */
const variantClasses: Record<BadgeVariant, string> = {
  green:  'bg-[var(--green-tint)] text-[var(--green)]',
  red:    'bg-[var(--error-tint)] text-[var(--error)]',
  amber:  'bg-[var(--amber-tint)] text-[var(--amber-text)]',
  indigo: 'bg-[var(--blue-tint)] text-[var(--blue-dark)]',
  gray:   'bg-[var(--grey-tint)] text-[var(--ink-soft)]',
};

export const Badge: React.FC<BadgeProps> = ({ variant = 'gray', dot = false, children, className }) => (
  <span className={classNames(
    'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[15px] font-bold',
    variantClasses[variant], className,
  )}>
    {dot && (variant === 'green'
      ? <span className="live-dot" aria-hidden="true" />
      : <span className="w-2.5 h-2.5 rounded-full bg-current shrink-0" aria-hidden="true" />)}
    {children}
  </span>
);
