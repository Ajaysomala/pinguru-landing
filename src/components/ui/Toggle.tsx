import React from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}

export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, disabled = false, label }) => (
  <label className={`flex items-center gap-2.5 select-none min-h-[44px] ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
    <span className="relative inline-flex shrink-0">
      <input
        type="checkbox"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className="sr-only peer"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
        disabled={disabled}
      />
      <span
        aria-hidden="true"
        className={`block w-12 h-7 rounded-full border transition-all duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-cyan-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-transparent ${
          checked
            ? 'bg-gradient-to-r from-violet-600 via-pink-500 to-cyan-500 border-white/25 shadow-[0_0_18px_rgba(124,58,237,0.5)]'
            : 'bg-slate-400/30 dark:bg-white/10 border-[var(--glass-border)]'
        }`}
      />
      <span
        aria-hidden="true"
        className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-md transition-transform duration-200 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </span>
    {label && <span className="text-sm font-semibold text-[var(--text-1)]">{label}</span>}
  </label>
);
