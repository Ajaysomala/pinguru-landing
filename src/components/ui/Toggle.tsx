import React from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}

export const Toggle: React.FC<ToggleProps> = ({ checked, onChange, disabled = false, label }) => (
  <label className="flex items-center gap-2 cursor-pointer select-none min-h-[44px]">
    <div className="relative">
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
      <div className={`w-11 h-6 rounded-full transition-colors duration-200 ${
        checked ? 'bg-primary' : 'bg-slate-300 dark:bg-zinc-600'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`} />
      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`} />
    </div>
    {label && <span className="text-sm font-medium text-slate-700">{label}</span>}
  </label>
);
