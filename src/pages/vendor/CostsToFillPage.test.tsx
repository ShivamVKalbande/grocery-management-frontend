import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inventoryApi } from '../../features/inventory/inventoryApi';
import CostsToFillPage from './CostsToFillPage';

vi.mock('../../features/inventory/inventoryApi', () => ({ inventoryApi: { listMissingCosts: vi.fn(), fillCost: vi.fn() } }));

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CostsToFillPage />
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(inventoryApi.listMissingCosts).mockResolvedValue([
    {
      batchId: 9, productId: 4, name: 'Sugar', sizeLabel: null, unit: 'KG', lastPurchasePrice: '40.00',
      quantityReceived: '20.000', quantityLeft: '17.000', source: 'PURCHASE', note: null, receivedAt: '2026-11-17T10:00:00Z', recordedBy: 'Ravi',
    },
  ]);
  vi.mocked(inventoryApi.fillCost).mockResolvedValue({ salesUpdated: 1, stillToFill: 0 });
});

describe('Costs to fill in', () => {
  it('lists the staff delivery with who recorded it, starts from last time\'s price, and saves the new one', async () => {
    renderPage();
    expect(await screen.findByText('Sugar')).toBeTruthy();
    expect(screen.getByText('20 KG')).toBeTruthy();
    expect(screen.getByText(/New stock arrived/)).toBeTruthy();
    expect(screen.getByText(/by Ravi/)).toBeTruthy();
    expect(screen.getByText(/17 KG still on the shelf/)).toBeTruthy();
    const box = screen.getByLabelText(/You paid ₹ for one KG/) as HTMLInputElement;
    expect(box.value).toBe('40.00');
    await userEvent.clear(box);
    await userEvent.type(box, '42.5');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(inventoryApi.fillCost).toHaveBeenCalledWith(9, '42.5'));
  });

  it('refuses a price that isn\'t an amount', async () => {
    renderPage();
    const box = await screen.findByLabelText(/You paid ₹ for one KG/);
    await userEvent.clear(box);
    await userEvent.type(box, 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Enter a price like 42 or 42.50')).toBeTruthy();
    expect(inventoryApi.fillCost).not.toHaveBeenCalled();
  });

  it('says so when there is nothing to fill in', async () => {
    vi.mocked(inventoryApi.listMissingCosts).mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/Nothing to fill in/)).toBeTruthy();
  });
});
