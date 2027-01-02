import React from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}

/** Flat switch: blue when on, control grey when off, slides in 250ms. */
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
        className={`pg-switch-track block w-[52px] h-8 rounded-full border peer-focus-visible:ring-[3px] peer-focus-visible:ring-[var(--blue)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-white ${
          checked
            ? 'bg-[var(--blue)] border-[var(--blue)]'
            : 'bg-[var(--control)] border-[var(--control)]'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pg-switch-thumb absolute top-[3px] left-0 w-[26px] h-[26px] bg-white rounded-full ${
          checked ? 'translate-x-[23px]' : 'translate-x-[3px]'
        }`}
      />
    </span>
    {label && <span className="text-base font-semibold text-[var(--ink)]">{label}</span>}
  </label>
);
