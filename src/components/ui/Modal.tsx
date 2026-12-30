import React, { useEffect, useRef, useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
  id?: string;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidth = 'max-w-lg',
  id,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const reactId = useId();
  const titleId = id ? `${id}-title` : `modal-title-${reactId.replace(/:/g, '')}`;

  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useFocusTrap(modalRef, open, onClose);

  if (!open) return null;

  const content = (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Excluded from accessibility tree & tab order backdrop */}
      <div
        className="pg-modal-overlay fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Accessible Dialog container */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`pg-modal-sheet relative z-10 w-full ${maxWidth} max-h-[92dvh] sm:max-h-[90vh] flex flex-col animate-scale-in rounded-t-[28px] sm:rounded-[24px] outline-none overflow-hidden`}
      >
        <div className="h-[3px] shrink-0 bg-gradient-to-r from-violet-600 via-pink-500 to-cyan-400" aria-hidden="true" />
        <div className="mx-auto mt-2 mb-1 h-1 w-10 rounded-full bg-[var(--glass-border)] sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 pt-3 sm:pt-5 pb-0 flex-shrink-0">
          <h2 id={titleId} className="font-display font-extrabold tracking-tight text-lg text-[var(--text-1)] min-w-0">
            {title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-2)] hover:text-[var(--text-1)] hover:border-violet-400/60 transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-5 sm:px-6 py-4 sm:py-5 overflow-y-auto flex-1 text-[var(--text-1)]">{children}</div>
        {footer && (
          <div className="px-5 sm:px-6 py-4 border-t border-[var(--glass-border)] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 flex-shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(content, document.body);
};
