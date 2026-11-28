import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  accent?: 'pen' | 'leaf' | 'turmeric';
  /** md = forms with one column (default) · lg / xl = wider forms that lay fields side by side. */
  size?: 'md' | 'lg' | 'xl';
}

const ACCENT_BAR: Record<NonNullable<ModalProps['accent']>, string> = {
  pen: 'bg-pen',
  leaf: 'bg-leaf',
  turmeric: 'bg-turmeric',
};

const WIDTH: Record<NonNullable<ModalProps['size']>, string> = {
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
};

/**
 * Never taller than the screen: the title stays at the top and only the body scrolls. On a phone it fills the
 * width and rises from the bottom; from tablet width up it's a centred window. The page behind doesn't scroll.
 * Put a `<ModalFooter>` at the end of a form to keep its main button in view while the form scrolls.
 */
export function Modal({ title, onClose, children, accent = 'pen', size = 'md' }: ModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[100dvh] w-full flex-col overflow-hidden rounded-t-panel bg-paper shadow-[0_24px_60px_-20px_rgb(23_33_43/0.45)] sm:max-h-[calc(100dvh-2rem)] sm:rounded-panel ${WIDTH[size]}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-ink/10 py-3 pr-3 pl-5 sm:pl-6">
          <h2 className="flex min-w-0 items-center gap-3 font-display text-2xl font-semibold">
            <span aria-hidden className={`h-5 w-1 shrink-0 rounded-full ${ACCENT_BAR[accent]}`} />
            <span className="truncate">{title}</span>
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid size-10 shrink-0 place-items-center rounded-control text-ink-soft hover:bg-paper-dim hover:text-ink"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
      </div>
    </div>
  );
}

/** A form's main button bar that stays visible at the bottom of the window while the form scrolls.
 * -bottom-5 cancels the body's bottom padding, so nothing shows underneath it. */
export function ModalFooter({ children, flush = true }: { children: ReactNode; flush?: boolean }) {
  return (
    <div className={`sticky -bottom-5 z-10 -mx-5 flex flex-wrap justify-end gap-3 border-t border-ink/10 bg-paper px-5 py-3 sm:-mx-6 sm:px-6 ${flush ? '-mb-5' : ''}`}>
      {children}
    </div>
  );
}
