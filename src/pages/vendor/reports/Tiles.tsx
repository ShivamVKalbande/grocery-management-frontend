/** One figure in a report: the label, then the number set large in the heading face. */
export function Tile({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-panel bg-paper-dim px-5 py-4">
      <div className="text-sm text-ink-soft">{label}</div>
      <div className="num mt-1 font-display text-[1.875rem] leading-none font-bold">{value}</div>
      {hint && <div className="mt-1.5 text-xs text-ink-soft">{hint}</div>}
    </div>
  );
}
