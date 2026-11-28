import { describe, expect, it } from 'vitest';
import { endOfLocalDay, fromInputValue, presetRange, rangeParams, toInputValue } from './dateRange';

// Built from local-time components on purpose, so these hold in any timezone the tests run in.
const now = new Date(2026, 9, 9, 15, 30, 0); // 9 Oct 2026, 3:30pm local

describe('report date ranges are whole local days', () => {
  it('"today" runs from the first to the last millisecond of the day, so the whole day is included', () => {
    const { from, to } = presetRange('today', now);
    expect([from.getHours(), from.getMinutes(), from.getSeconds()]).toEqual([0, 0, 0]);
    expect([to.getHours(), to.getMinutes(), to.getSeconds(), to.getMilliseconds()]).toEqual([23, 59, 59, 999]);
    expect(toInputValue(from)).toBe('2026-10-09');
    expect(toInputValue(to)).toBe('2026-10-09');
  });

  it('"last 7 days" includes today and the six days before (7 days, not 8)', () => {
    expect(toInputValue(presetRange('7d', now).from)).toBe('2026-10-03');
  });

  it('"last 30 days" and "this month" start where they should, including across a month boundary', () => {
    expect(toInputValue(presetRange('30d', now).from)).toBe('2026-09-10');
    expect(toInputValue(presetRange('month', now).from)).toBe('2026-10-01');
    expect(toInputValue(presetRange('7d', new Date(2026, 2, 3)).from)).toBe('2026-02-25');
  });

  it('a picked end date covers that whole day, not just its first instant', () => {
    const picked = endOfLocalDay(fromInputValue('2026-10-09'));
    expect(picked.getHours()).toBe(23);
    // an order placed at 11:50pm that evening falls inside the range
    expect(new Date(2026, 9, 9, 23, 50).getTime()).toBeLessThanOrEqual(picked.getTime());
  });

  it('sends exact instants to the API, never a bare date', () => {
    const p = rangeParams(presetRange('today', now));
    expect(p.dateFrom).toMatch(/T.*Z$/);
    expect(new Date(p.dateTo).getTime()).toBeGreaterThan(new Date(p.dateFrom).getTime());
  });

  it('round-trips date input values', () => {
    expect(toInputValue(fromInputValue('2026-01-05'))).toBe('2026-01-05');
  });
});
