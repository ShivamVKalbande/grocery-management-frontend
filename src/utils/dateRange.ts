// Report date ranges are whole *local* days (the shop's own calendar), sent to the API as exact instants.
// A bare "2026-10-09" would mean midnight at the START of the 9th and silently drop that day's orders.
export interface DateRange {
  from: Date;
  to: Date;
}
export type RangePreset = 'today' | '7d' | '30d' | 'month';

export const startOfLocalDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
export const endOfLocalDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

export function presetRange(preset: RangePreset, now = new Date()): DateRange {
  const to = endOfLocalDay(now);
  switch (preset) {
    case 'today':
      return { from: startOfLocalDay(now), to };
    case '7d':
      return { from: startOfLocalDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)), to };
    case '30d':
      return { from: startOfLocalDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)), to };
    case 'month':
      return { from: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0), to };
  }
}

const pad = (n: number) => String(n).padStart(2, '0');
/** For <input type="date"> */
export const toInputValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromInputValue = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
};

export const rangeParams = (r: DateRange) => ({ dateFrom: r.from.toISOString(), dateTo: r.to.toISOString() });
