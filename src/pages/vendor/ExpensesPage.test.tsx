import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expensesApi, type ExpenseMonth } from '../../features/expenses/expensesApi';
import ExpensesPage from './ExpensesPage';
import { currentMonth } from '../../features/team/salaryApi';

vi.mock('../../features/expenses/expensesApi', async (orig) => ({
  ...(await orig<typeof import('../../features/expenses/expensesApi')>()),
  expensesApi: { month: vi.fn(), add: vi.fn(), update: vi.fn(), remove: vi.fn(), bills: vi.fn(), addBill: vi.fn(), updateBill: vi.fn(), payBill: vi.fn() },
}));

const monthData = (over: Partial<ExpenseMonth> = {}): ExpenseMonth => ({
  month: '2026-11',
  total: '1940.50',
  lastMonthTotal: '1500.00',
  change: '440.50',
  byCategory: [
    { category: 'Electricity bill', total: '1840.00', count: 1, lastMonth: '1500.00' },
    { category: 'Diwali decoration', total: '100.50', count: 1, lastMonth: '0.00' },
  ],
  expenses: [
    { id: 1, category: 'Electricity bill', amount: '1840.00', paidOn: '2026-11-20', method: 'UPI', note: null, billId: null, billMonth: null, recordedBy: 'Shiv Owner' },
    { id: 2, category: 'Diwali decoration', amount: '100.50', paidOn: '2026-11-02', method: 'CASH', note: 'Lights', billId: null, billMonth: null, recordedBy: 'Shiv Owner' },
  ],
  due: [
    { id: 7, name: 'Shop rent', category: 'Rent', amount: '15000.00', dayOfMonth: 5, method: 'BANK', active: true, dueOn: '2026-11-05', state: 'LATE', lastPaid: '15000.00' },
    { id: 8, name: 'MSEB electricity', category: 'Electricity bill', amount: null, dayOfMonth: 28, method: null, active: true, dueOn: '2026-11-28', state: 'UPCOMING', lastPaid: '1500.00' },
  ],
  ...over,
});

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ExpensesPage />
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(expensesApi.month).mockResolvedValue(monthData());
  vi.mocked(expensesApi.add).mockResolvedValue({} as never);
  vi.mocked(expensesApi.payBill).mockResolvedValue({} as never);
  vi.mocked(expensesApi.bills).mockResolvedValue([]);
  vi.mocked(expensesApi.addBill).mockResolvedValue({ id: 9, name: 'Jio WiFi', category: 'Internet / WiFi', amount: '600.00', dayOfMonth: 10, method: null, active: true });
});

describe('Expenses', () => {
  it('shows the month\'s total against last month, bills due, what was spent and the categories in three languages', async () => {
    renderPage();
    expect(await screen.findByText('₹1,940.5')).toBeTruthy();
    expect(screen.getByText('₹440.5 more than last month')).toBeTruthy();
    const due = screen.getByRole('region', { name: 'Bills due' });
    expect(within(due).getByText('Late')).toBeTruthy();
    expect(within(due).getByText(/last time/)).toBeTruthy(); // the electricity bill's amount changes
    const spent = screen.getByRole('region', { name: 'Expenses this month' });
    expect(within(spent).getByText(/बिजली बिल · वीज बिल/)).toBeTruthy();
    expect(within(spent).getByText('Lights')).toBeTruthy();
  });

  it('adds an expense from the ready-made list', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Add expense' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.selectOptions(within(dialog).getByLabelText('What was it for?'), 'Tea and snacks');
    expect(within(dialog).getByRole('option', { name: 'Tea and snacks · चाय-नाश्ता · चहा-नाश्ता' })).toBeTruthy();
    await userEvent.type(within(dialog).getByLabelText('Amount (₹)'), '60');
    await userEvent.click(within(dialog).getByText('Cash'));
    await userEvent.type(within(dialog).getByLabelText('Note (optional)'), 'Chai for the team');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add expense' }));
    await waitFor(() => expect(expensesApi.add).toHaveBeenCalledTimes(1));
    expect(vi.mocked(expensesApi.add).mock.calls[0][0]).toMatchObject({ category: 'Tea and snacks', amount: '60', method: 'CASH', note: 'Chai for the team' });
  });

  it('"Other" lets them write their own; nothing is sent without a category and amount', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Add expense' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add expense' }));
    expect(within(dialog).getByText('Choose what it was for')).toBeTruthy();
    expect(expensesApi.add).not.toHaveBeenCalled();
    await userEvent.selectOptions(within(dialog).getByLabelText('What was it for?'), '__other__');
    await userEvent.type(within(dialog).getByLabelText('Your own category'), 'Diwali decoration');
    await userEvent.type(within(dialog).getByLabelText('Amount (₹)'), '250');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add expense' }));
    await waitFor(() => expect(vi.mocked(expensesApi.add).mock.calls[0][0]).toMatchObject({ category: 'Diwali decoration', amount: '250' }));
  });

  it('marks a monthly bill paid for this month, starting from its usual amount', async () => {
    renderPage();
    const due = await screen.findByRole('region', { name: 'Bills due' });
    await userEvent.click(within(due).getAllByRole('button', { name: 'Mark paid' })[0]);
    const dialog = screen.getByRole('dialog');
    expect((within(dialog).getByLabelText('Amount (₹)') as HTMLInputElement).value).toBe('15000');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark paid' }));
    await waitFor(() => expect(expensesApi.payBill).toHaveBeenCalledWith(7, expect.objectContaining({ month: currentMonth(), amount: '15000', method: 'BANK' })));
  });

  it('adds a monthly bill', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Monthly bills' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add a monthly bill' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Jio WiFi');
    await userEvent.selectOptions(screen.getByLabelText('What was it for?'), 'Internet / WiFi');
    await userEvent.type(screen.getByLabelText('Usual amount (₹, optional)'), '600');
    await userEvent.selectOptions(screen.getByLabelText('Due every month on'), '10');
    await userEvent.click(screen.getByRole('button', { name: 'Add bill' }));
    await waitFor(() => expect(expensesApi.addBill).toHaveBeenCalledWith({ name: 'Jio WiFi', category: 'Internet / WiFi', amount: '600', dayOfMonth: 10 }));
  });
});
