import type { SalesReport } from '../../../features/reports/reportsApi';

/**
 * A plain bar chart — no charting library. The bars are only a visual aid (heights are relative, so
 * a float is fine here); every actual amount is printed from the server's exact decimal string, and
 * the table beneath carries the same data for anyone who can't read a chart.
 */
export function SalesBars({ points }: { points: SalesReport['points'] }) {
  const max = Math.max(...points.map((p) => Number(p.sales)), 0);
  if (points.length === 0 || max === 0) return null;
  return (
    <div role="img" aria-label="Sales by period, bar chart. The same figures are in the table below." className="flex h-44 items-end gap-1.5 border-b border-ink/25 pt-2 sm:gap-3">
      {points.map((p) => (
        <div key={p.period} className="group relative flex h-full min-w-1 max-w-14 flex-1 flex-col justify-end" title={`${p.period}: ₹${p.sales} (${p.orderCount} orders)`}>
          <div className="rounded-t-sm bg-pen group-hover:bg-pen-deep" style={{ height: `${Math.max((Number(p.sales) / max) * 100, 2)}%` }} />
        </div>
      ))}
    </div>
  );
}
