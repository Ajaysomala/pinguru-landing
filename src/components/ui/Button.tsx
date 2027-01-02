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

/* Flat clear buttons: blue primary, white secondary with a control
   border, solid error/green for danger/success. No gradients or shadows. */
const variantClasses: Record<Variant, string> = {
  primary: 'bg-[var(--blue)] text-white border border-[var(--blue)] hover:bg-[var(--blue-dark)] hover:border-[var(--blue-dark)]',
  ghost:   'bg-[var(--white)] text-[var(--ink)] border-[1.5px] border-[var(--control)] hover:bg-[var(--blue-tint)] hover:border-[var(--blue)]',
  danger:  'bg-[var(--error)] text-white border border-[var(--error)] hover:bg-[var(--error-dark)] hover:border-[var(--error-dark)]',
  outline: 'bg-[var(--white)] text-[var(--ink)] border-[1.5px] border-[var(--control)] hover:bg-[var(--blue-tint)] hover:border-[var(--blue)]',
  success: 'bg-[var(--green)] text-white border border-[var(--green)] hover:bg-[var(--green-dark)] hover:border-[var(--green-dark)]',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-4 min-h-[44px] text-[15px] gap-1.5 rounded-[14px]',
  md: 'px-5 min-h-[48px] text-base gap-2 rounded-[16px]',
  lg: 'px-7 min-h-[52px] text-base gap-2.5 rounded-[16px]',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary', size = 'md', loading = false,
  icon, fullWidth = false, children, className, disabled, ...props
}) => (
  <button
    className={classNames(
      'inline-flex items-center justify-center font-sans font-bold transition-colors duration-[250ms] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:opacity-55 disabled:cursor-not-allowed',
      variantClasses[variant], sizeClasses[size],
      fullWidth ? 'w-full' : '', className,
    )}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    {...props}
  >
    {loading ? (
      <svg className="animate-spin h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
      </svg>
    ) : icon}
    {children}
  </button>
);
