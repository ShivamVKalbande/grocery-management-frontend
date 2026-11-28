import { useId, useState } from 'react';
import { EXPENSE_CATEGORIES, OTHER_CATEGORY } from './categories';

const OTHER = '__other__';
const three = (c: { en: string; hi: string; mr: string }) => `${c.en} · ${c.hi} · ${c.mr}`;

/** What the money was for: the ready-made list (English / Hindi / Marathi) or "Other" to write it. */
export function CategoryPicker({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const id = useId();
  const [other, setOther] = useState(value !== '' && !EXPENSE_CATEGORIES.some((c) => c.en === value));
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink-soft">
        What was it for?
      </label>
      <select
        id={id}
        className="field"
        value={other ? OTHER : value}
        aria-invalid={!!error}
        onChange={(e) => {
          if (e.target.value === OTHER) {
            setOther(true);
            onChange('');
          } else {
            setOther(false);
            onChange(e.target.value);
          }
        }}
      >
        <option value="">Choose…</option>
        {EXPENSE_CATEGORIES.map((c) => (
          <option key={c.en} value={c.en}>
            {three(c)}
          </option>
        ))}
        <option value={OTHER}>{three(OTHER_CATEGORY)}</option>
      </select>
      {other && (
        <input
          aria-label="Your own category"
          autoFocus
          className="field"
          value={value}
          maxLength={100}
          placeholder="e.g. Diwali decoration / दिवाली सजावट"
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {error && <p className="text-sm text-brick">{error}</p>}
    </div>
  );
}
