import React from 'react';
import { CheckCircle2, Circle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface Step {
  id: string;
  label: string;
  done: boolean;
  href: string;
}

interface StepChecklistProps {
  steps: Step[];
}

export const StepChecklist: React.FC<StepChecklistProps> = ({ steps }) => (
  <ol className="flex flex-col gap-2 list-none">
    {steps.map((step, i) => (
      <li key={step.id}>
        <Link
          to={step.done ? '#' : step.href}
          aria-disabled={step.done || undefined}
          aria-label={step.done ? `${step.label} (done)` : step.label}
          className={`flex items-center gap-3 px-3.5 min-h-[52px] py-2.5 rounded-[16px] transition-colors duration-[250ms] ${
            step.done
              ? 'cursor-default'
              : 'bg-[var(--grey-tint)] hover:bg-[var(--blue-tint)] cursor-pointer group'
          }`}
        >
          {step.done ? (
            <CheckCircle2 size={22} className="text-[var(--green)] flex-shrink-0" aria-hidden="true" />
          ) : (
            <Circle size={22} className="text-[var(--ink-soft)] flex-shrink-0" aria-hidden="true" />
          )}
          <span className={`text-base flex-1 min-w-0 ${step.done ? 'line-through text-[var(--ink-soft)]' : 'text-[var(--ink)] font-semibold'}`}>
            {i + 1}. {step.label}
          </span>
          {!step.done && (
            <ArrowRight size={18} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
          )}
        </Link>
      </li>
    ))}
  </ol>
);
