import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reportsApi } from '../../features/reports/reportsApi';
import ReportsPage from './ReportsPage';

vi.mock('../../features/reports/reportsApi', () => ({
  reportsApi: { sales: vi.fn(), orders: vi.fn(), payments: vi.fn(), stockMovements: vi.fn() },
}));
const sales = vi.mocked(reportsApi.sales);

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ReportsPage />
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  // Same shape and numbers the real backend returned for three ₹10.10 orders.
  sales.mockResolvedValue({ groupBy: 'day', totals: { sales: '30.30', orders: 3 }, points: [{ period: '2026-10-09', orderCount: 3, sales: '30.30' }] });
});

describe('sales report', () => {
  it('shows the server\'s totals and works out the average order from them', async () => {
    renderPage();
    expect(await screen.findByText('₹30.30', { selector: 'div' })).toBeTruthy();
    expect(screen.getByText('₹10.10')).toBeTruthy(); // 30.30 / 3
    expect(screen.getAllByText('2026-10-09').length).toBeGreaterThan(0);
  });

  it('asks for the last 30 whole local days by default, and re-queries by month when switched', async () => {
    renderPage();
    await waitFor(() => expect(sales).toHaveBeenCalled());
    const first = sales.mock.calls[0][0];
    expect(first.groupBy).toBe('day');
    const from = new Date(first.dateFrom!);
    const to = new Date(first.dateTo!);
    expect([from.getHours(), from.getMinutes()]).toEqual([0, 0]);
    expect([to.getHours(), to.getMinutes()]).toEqual([23, 59]);
    expect(Math.round((to.getTime() - from.getTime()) / 86_400_000)).toBe(30);

    await userEvent.click(screen.getByRole('button', { name: 'By month' }));
    await waitFor(() => expect(sales.mock.calls.some((c) => c[0].groupBy === 'month')).toBe(true));
  });

  it('says so plainly when there were no sales', async () => {
    sales.mockResolvedValue({ groupBy: 'day', totals: { sales: '0.00', orders: 0 }, points: [] });
    renderPage();
    expect(await screen.findByText('No sales in this period.')).toBeTruthy();
    // Sales and Average order both read ₹0.00 — and the average must not be a divide-by-zero NaN.
    expect(screen.getAllByText('₹0.00', { selector: 'div.num' })).toHaveLength(2);
    expect(screen.queryByText(/NaN/)).toBeNull();
  });
});
