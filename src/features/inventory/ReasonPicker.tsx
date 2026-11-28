import { useId, useState } from 'react';
import { OTHER_REASON, STOCK_REASONS, reasonsFor, threeLanguages } from './stockReasons';

const OTHER = '__other__';

/**
 * Pick a reason from the ready-made list (English / Hindi / Marathi), or "Other" to write your own.
 * `value` is the text that will be saved: the English reason, or what they typed.
 */
export function ReasonPicker({
  value,
  onChange,
  direction = 'both',
  label = 'Reason (optional)',
  compact = false,
}: {
  value: string;
  onChange: (reason: string) => void;
  direction?: 'add' | 'remove' | 'both';
  label?: string;
  compact?: boolean; // one line, for the bar at the bottom of the Stock adjustment tab
}) {
  const id = useId();
  const options = reasonsFor(direction);
  const preset = STOCK_REASONS.find((r) => r.en === value);
  // Typed reasons (and a ready-made one that doesn't fit the current direction) show as "Other".
  const [other, setOther] = useState(value !== '' && !options.some((r) => r.en === value));
  const selected = other ? OTHER : preset && options.includes(preset) ? preset.en : '';

  const lineClass = 'field text-sm';

  return (
    <div className={compact ? 'flex min-w-0 flex-1 flex-wrap items-end gap-3 sm:max-w-xl' : 'flex flex-col gap-1.5'}>
      <div className={compact ? 'flex min-w-0 flex-1 flex-col' : 'flex flex-col gap-1.5'}>
        <label htmlFor={id} className={compact ? 'sr-only' : 'text-sm font-medium text-ink-soft'}>
          {label}
        </label>
        <select
          id={id}
          value={selected}
          onChange={(e) => {
            const v = e.target.value;
            if (v === OTHER) {
              setOther(true);
              onChange('');
            } else {
              setOther(false);
              onChange(v);
            }
          }}
          className={`${lineClass} min-w-0`}
        >
          <option value="">{compact ? 'Reason (optional)…' : 'Choose a reason…'}</option>
          {options.map((r) => (
            <option key={r.en} value={r.en}>
              {threeLanguages(r)}
            </option>
          ))}
          <option value={OTHER}>{threeLanguages(OTHER_REASON)}</option>
        </select>
      </div>
      {other && (
        <input
          aria-label="Your reason"
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Write the reason / कारण लिखें / कारण लिहा"
          maxLength={200}
          className={`${lineClass} ${compact ? 'min-w-0 flex-1' : ''}`}
        />
      )}
    </div>
  );
}
