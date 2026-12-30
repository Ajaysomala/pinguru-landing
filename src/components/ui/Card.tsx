import React from 'react';
import { classNames } from '../../lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className, padding = true }) => (
  <div className={classNames(
    'glass',
    padding ? 'p-5 sm:p-6' : '',
    className,
  )}>
    {children}
  </div>
);

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

export const CardHeader: React.FC<CardHeaderProps> = ({ title, subtitle, action, className }) => (
  <div className={classNames('flex items-start justify-between gap-3 mb-4', className)}>
    <div className="min-w-0">
      <h3 className="font-display font-bold text-[var(--text-1)] text-base">{title}</h3>
      {subtitle && <p className="text-sm text-[var(--text-2)] mt-0.5">{subtitle}</p>}
    </div>
    {action && <div className="flex-shrink-0">{action}</div>}
  </div>
);
