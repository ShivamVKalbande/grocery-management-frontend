import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reportsApi, type ProfitReport } from '../../../features/reports/reportsApi';
import { presetRange } from '../../../utils/dateRange';
import { ProfitTab } from './ProfitTab';

vi.mock('../../../features/reports/reportsApi', () => ({ reportsApi: { profit: vi.fn() } }));
const profit = vi.mocked(reportsApi.profit);

const report = (over: Partial<ProfitReport['totals']> = {}, points: ProfitReport['points'] = []): ProfitReport => ({
  groupBy: 'day',
  totals: { sales: '150.00', costedSales: '150.00', cost: '120.00', profit: '30.00', marginPercent: '20.0', orders: 1, uncostedLines: 0, expenses: '0.00', salariesPaid: '0.00', profitAfterExpenses: '30.00', netProfit: '30.00', ...over },
  points,
  topProducts: [],
});
const renderTab = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProfitTab range={presetRange('30d')} />
    </QueryClientProvider>
  );

beforeEach(() => vi.clearAllMocks());

describe('Profit report', () => {
  it('shows what was sold, what it cost, the profit and the margin', async () => {
    profit.mockResolvedValue(report({}, [{ period: '2026-10-09', orderCount: 1, sales: '150.00', cost: '120.00', profit: '30.00', uncostedLines: 0 }]));
    renderTab();
    expect(await screen.findByText('₹150.00', { selector: 'div.num' })).toBeTruthy();
    expect(screen.getByText('₹120.00', { selector: 'div.num' })).toBeTruthy();
    expect(screen.getByText('₹30.00', { selector: 'div.num' })).toBeTruthy();
    expect(screen.getByText('20.0%')).toBeTruthy();
    expect(screen.queryByText(/no purchase price/)).toBeNull();
  });

  it('says plainly when some sales have no known cost, rather than overstating profit', async () => {
    profit.mockResolvedValue(report({ uncostedLines: 2 }, [{ period: '2026-10-09', orderCount: 1, sales: '150.00', cost: '120.00', profit: '30.00', uncostedLines: 2 }]));
    renderTab();
    expect(await screen.findByText(/2 items sold in this period have no purchase price/)).toBeTruthy();
  });

  it('shows a dash, not NaN, for the margin when nothing sold has a known cost', async () => {
    profit.mockResolvedValue(report({ marginPercent: null, profit: '0.00', cost: '0.00', costedSales: '0.00' }));
    renderTab();
    expect(await screen.findByText('—', { selector: 'div.num' })).toBeTruthy();
    expect(screen.queryByText(/NaN/)).toBeNull();
    expect(screen.getByText('No sales in this period.')).toBeTruthy();
  });

  it('asks for the last 30 whole local days by default', async () => {
    profit.mockResolvedValue(report());
    renderTab();
    await screen.findByText('Profit');
    const p = profit.mock.calls[0][0];
    expect(p.groupBy).toBe('day');
    expect([new Date(p.dateFrom!).getHours(), new Date(p.dateTo!).getHours()]).toEqual([0, 23]);
  });

  it('owner: takes expenses and salaries off the profit to show net profit', async () => {
    profit.mockResolvedValue(report({ profit: '200.00', expenses: '70.00', salariesPaid: '100.00', profitAfterExpenses: '130.00', netProfit: '30.00' }));
    renderTab();
    const box = await screen.findByRole('region', { name: 'Net profit' });
    expect(box.textContent).toContain('Profit on goods₹200.00');
    expect(box.textContent).toContain('₹70.00');
    expect(box.textContent).toContain('Salaries paid₹100.00');
    expect(box.textContent).toContain('Net profit₹30.00');
  });

  it('manager: profit after expenses, without salaries (the owner\'s only)', async () => {
    profit.mockResolvedValue(report({ profit: '200.00', expenses: '70.00', salariesPaid: null, profitAfterExpenses: '130.00', netProfit: null }));
    renderTab();
    const box = await screen.findByRole('region', { name: 'Net profit' });
    expect(box.textContent).toContain('Profit after expenses₹130.00');
    expect(box.textContent).not.toContain('Salaries paid');
    expect(box.textContent).toContain('only the owner sees them');
  });

  it('a loss shows in red', async () => {
    profit.mockResolvedValue(report({ profit: '20.00', expenses: '70.00', salariesPaid: '0.00', profitAfterExpenses: '-50.00', netProfit: '-50.00' }));
    renderTab();
    expect((await screen.findByText('−₹50.00')).className).toContain('text-brick');
  });
});
