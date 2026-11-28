import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inventoryApi } from '../../../features/inventory/inventoryApi';
import type { Product } from '../../../features/products/types';
import { AdjustStockModal } from './AdjustStockModal';

// Owner/manager by default; a test can switch to staff who may not see purchase prices.
const cost = vi.hoisted(() => ({ visible: true }));
vi.mock('../../../hooks/useCanSeeCosts', () => ({ useCanSeeCosts: () => cost.visible }));

vi.mock('../../../features/inventory/inventoryApi', () => ({ inventoryApi: { adjust: vi.fn(), getForProduct: vi.fn() } }));
const adjust = vi.mocked(inventoryApi.adjust);

const colgate = { id: 4, name: 'Colgate 100g', unit: 'PIECE', purchasePrice: '80.00', sellingPrice: '95.00', currentStock: '5.000' } as unknown as Product;
const renderModal = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AdjustStockModal product={colgate} onClose={() => {}} />
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  cost.visible = true;
  adjust.mockResolvedValue({} as never);
  vi.mocked(inventoryApi.getForProduct).mockResolvedValue({
    productId: 4, name: 'Colgate 100g', currentStock: '5.000', minStockThreshold: '2.000', isLowStock: false,
    batches: [{ id: 1, quantityReceived: '20.000', quantityLeft: '5.000', purchasePrice: '80.00', source: 'OPENING', note: null, receivedAt: '2026-11-01T10:00:00Z' }],
  });
});

describe('new stock at new prices', () => {
  it('the Colgate example: the owner chooses when the new ₹100 starts — now by default', async () => {
    renderModal();
    expect(await screen.findByText(/bought at/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Quantity (PIECE)'), '20');
    const cost = screen.getByLabelText(/What you paid for each PIECE/);
    expect((cost as HTMLInputElement).value).toBe('80.00');
    await userEvent.clear(cost);
    await userEvent.type(cost, '85');
    expect(screen.getByText(/stock already on the shelf stays at the price you paid/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText(/New selling price/), '100');
    expect(screen.getByText('When should the new price start?')).toBeTruthy();
    expect((screen.getByLabelText(/Now, for all stock/) as HTMLInputElement).checked).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() =>
      expect(adjust).toHaveBeenCalledWith(4, expect.objectContaining({ type: 'PURCHASE', quantity: '20', purchasePrice: '85', sellingPrice: '100', priceStarts: 'NOW' }))
    );
  });

  it('can keep ₹95 until the 5 old ones are sold', async () => {
    renderModal();
    await userEvent.type(screen.getByLabelText('Quantity (PIECE)'), '20');
    await userEvent.type(screen.getByLabelText(/New selling price/), '100');
    await userEvent.click(screen.getByLabelText(/When the old stock is sold out/));
    expect(screen.getByText(/Customers keep seeing ₹95.00 until the 5 PIECE on the shelf are sold/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(adjust).toHaveBeenCalledWith(4, expect.objectContaining({ sellingPrice: '100', priceStarts: 'AFTER_OLD_STOCK' })));
  });

  it('leaves the selling price alone when it isn’t changed, and sends no prices with other changes', async () => {
    renderModal();
    await userEvent.type(screen.getByLabelText('Quantity (PIECE)'), '3');
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(adjust).toHaveBeenCalledTimes(1));
    expect(adjust.mock.calls[0][1]).not.toHaveProperty('sellingPrice');
    expect(adjust.mock.calls[0][1]).not.toHaveProperty('priceStarts');

    adjust.mockClear();
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'DAMAGE');
    expect(screen.queryByLabelText(/What you paid/)).toBeNull();
    // Only reasons for stock going out; the English text is sent.
    expect(screen.queryByRole('option', { name: /Found extra stock/ })).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText('Reason (optional)'), 'Rats or insects');
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(adjust).toHaveBeenCalledTimes(1));
    expect(adjust.mock.calls[0][1]).not.toHaveProperty('purchasePrice');
    expect(adjust.mock.calls[0][1]).toMatchObject({ type: 'DAMAGE', reason: 'Rats or insects' });
  });
});

describe('staff who may not see purchase prices', () => {
  it('record new stock with the quantity only; no prices are shown or sent', async () => {
    cost.visible = false;
    vi.mocked(inventoryApi.getForProduct).mockResolvedValue({
      productId: 4, name: 'Colgate 100g', currentStock: '5.000', minStockThreshold: '2.000', isLowStock: false, costsHidden: true,
      batches: [{ id: 1, quantityReceived: '20.000', quantityLeft: '5.000', purchasePrice: null, source: 'OPENING', note: null, receivedAt: '2026-11-01T10:00:00Z' }],
    });
    renderModal();
    expect(await screen.findByText('On the shelf, oldest first')).toBeTruthy();
    expect(screen.queryByText(/bought at/)).toBeNull();
    expect(screen.queryByLabelText(/What you paid/)).toBeNull();
    expect(screen.getByText(/owner or a manager fills in what the shop paid/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Quantity (PIECE)'), '20');
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(adjust).toHaveBeenCalledTimes(1));
    expect(adjust.mock.calls[0][1]).toMatchObject({ type: 'PURCHASE', quantity: '20' });
    expect(adjust.mock.calls[0][1]).not.toHaveProperty('purchasePrice');
  });
});
