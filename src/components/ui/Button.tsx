import React from 'react';
import { classNames } from '../../lib/utils';

type Variant = 'primary' | 'ghost' | 'danger' | 'outline' | 'success';
type Size    = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

/* Primary = neon gradient pill; ghost/outline = glass; danger/success keep
   white-on-deep-stop contrast in both themes. */
const variantClasses: Record<Variant, string> = {
  primary: 'neon-btn border border-white/20',
  ghost:   'ghost-btn',
  danger:  'bg-gradient-to-r from-rose-600 to-rose-500 text-white border border-white/20 shadow-[0_10px_28px_rgba(225,29,72,0.4)] hover:shadow-[0_14px_36px_rgba(225,29,72,0.5)] hover:-translate-y-px active:scale-[0.98]',
  outline: 'ghost-btn',
  success: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border border-white/20 shadow-[0_10px_28px_rgba(5,150,105,0.38)] hover:shadow-[0_14px_36px_rgba(5,150,105,0.48)] hover:-translate-y-px active:scale-[0.98]',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-4 min-h-[40px] text-sm gap-1.5 rounded-full',
  md: 'px-5 min-h-[44px] text-sm gap-2 rounded-full',
  lg: 'px-7 min-h-[52px] text-base gap-2.5 rounded-full',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary', size = 'md', loading = false,
  icon, fullWidth = false, children, className, disabled, ...props
}) => (
  <button
    className={classNames(
      'inline-flex items-center justify-center font-display font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:opacity-55 disabled:cursor-not-allowed disabled:hover:translate-y-0',
      variantClasses[variant], sizeClasses[size],
      fullWidth ? 'w-full' : '', className,
    )}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    {...props}
  >
    {loading ? (
      <svg className="animate-spin h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
      </svg>
    ) : icon}
    {children}
  </button>
);
