import { useEffect, useState } from 'react';
import { isValidQuantity, stepQuantity } from '../../utils/money';

interface Props {
  value: string;
  unit: string;
  onChange: (next: string) => void;
  onRemove?: () => void;
}

const stepFor = (unit: string) => (unit === 'PIECE' ? '1' : '0.5');

/** +/- by a unit-appropriate step, or type an exact amount (e.g. 0.25 for a quarter kilo). */
export function QuantityStepper({ value, unit, onChange, onRemove }: Props) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  const step = (dir: 1 | -1) => {
    const next = stepQuantity(value, stepFor(unit), dir);
    if (next === null) onRemove?.();
    else onChange(next);
  };

  const commit = () => {
    if (isValidQuantity(draft)) onChange(draft);
    else setDraft(value); // reject anything invalid and snap back
  };

  const btn = 'grid h-10 w-10 place-items-center text-xl leading-none text-ink hover:bg-paper-dim';
  return (
    <div className="inline-flex items-center gap-2">
      <div className="inline-flex items-center overflow-hidden rounded-control border border-ink/25 bg-paper focus-within:border-pen">
      <button type="button" aria-label="Decrease quantity" className={btn} onClick={() => step(-1)}>
        −
      </button>
      <input
        aria-label={`Quantity in ${unit}`}
        inputMode="decimal"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget.blur(), e.preventDefault())}
        className="num h-10 w-14 border-x border-ink/15 bg-transparent text-center font-semibold outline-none"
      />
      <button type="button" aria-label="Increase quantity" className={btn} onClick={() => step(1)}>
        +
      </button>
      </div>
      <span className="text-sm text-ink-soft">{unit}</span>
    </div>
  );
}
