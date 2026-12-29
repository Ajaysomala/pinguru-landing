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
          className={`flex items-center gap-3 px-3.5 min-h-[48px] py-2.5 rounded-2xl border transition-all ${
            step.done
              ? 'border-transparent cursor-default'
              : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:border-violet-400/60 hover:shadow-[0_0_24px_rgba(124,58,237,0.25)] cursor-pointer group'
          }`}
        >
          {step.done ? (
            <CheckCircle2 size={20} className="text-emerald-500 dark:text-emerald-400 flex-shrink-0" aria-hidden="true" />
          ) : (
            <Circle size={20} className="text-[var(--text-3)] flex-shrink-0" aria-hidden="true" />
          )}
          <span className={`text-sm flex-1 min-w-0 ${step.done ? 'line-through text-[var(--text-2)]' : 'text-[var(--text-1)] font-semibold'}`}>
            {i + 1}. {step.label}
          </span>
          {!step.done && (
            <ArrowRight size={16} className="text-[var(--text-3)] group-hover:text-violet-500 group-hover:translate-x-0.5 transition-all shrink-0" aria-hidden="true" />
          )}
        </Link>
      </li>
    ))}
  </ol>
);
