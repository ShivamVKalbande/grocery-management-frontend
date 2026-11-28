import { type ButtonHTMLAttributes, forwardRef } from 'react';

/** pen = the shop's main action · turmeric = the customer's main action · ink = platform admin ·
 * leaf = a money-in / done action · outline = anything secondary. */
type Variant = 'pen' | 'leaf' | 'turmeric' | 'ink' | 'outline';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  pen: 'bg-pen text-paper hover:bg-pen-deep disabled:bg-pen/45',
  leaf: 'bg-leaf text-paper hover:bg-leaf-deep disabled:bg-leaf/45',
  turmeric: 'bg-turmeric text-ink hover:bg-[#e3a100] disabled:bg-turmeric/50 disabled:text-ink/60',
  ink: 'bg-ink text-paper hover:bg-ink/85 disabled:bg-ink/40',
  outline: 'bg-paper text-ink border border-ink/25 hover:border-ink/60 hover:bg-paper-dim disabled:text-ink-soft disabled:hover:bg-paper',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'pen', loading, disabled, className = '', children, ...rest }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 py-2 font-semibold transition-colors disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${className}`}
        {...rest}
      >
        {loading ? 'Please wait…' : children}
      </button>
    );
  }
);
Button.displayName = 'Button';
