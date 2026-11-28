import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { masterApi, type MasterItem } from '../../features/master/masterApi';
import MasterListPage from './MasterListPage';

// Owner/manager by default; a test can switch to staff who may not see purchase prices.
const cost = vi.hoisted(() => ({ visible: true }));
vi.mock('../../hooks/useCanSeeCosts', () => ({ useCanSeeCosts: () => cost.visible }));

vi.mock('../../features/master/masterApi', () => ({ masterApi: { list: vi.fn(), addToShop: vi.fn(), suggest: vi.fn(), updateOwn: vi.fn() } }));
const item = (o: Partial<MasterItem>): MasterItem =>
  ({ id: 1, sizeOf: null, sizeLabel: null, name: 'X', nameHi: null, nameMr: null, brand: null, categoryName: null, unit: 'PIECE', keywords: null, description: null, status: 'APPROVED', rejectReason: null, mine: false, myProductId: null, ...o }) as MasterItem;
const items = [
  item({ id: 1, name: 'Tata Salt', sizeLabel: '1 kg', nameMr: 'टाटा मीठ', brand: 'Tata', categoryName: 'Grocery' }),
  item({ id: 2, name: 'Parle G', sizeLabel: '80 g', myProductId: 9 }),
  item({ id: 3, name: 'Kolhapuri Gul', unit: 'KG', status: 'REJECTED', rejectReason: 'Add the pack size', mine: true }),
];

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <MasterListPage />
      </MemoryRouter>
    </QueryClientProvider>
  );

beforeEach(() => {
  cost.visible = true;
  vi.clearAllMocks();
  vi.mocked(masterApi.list).mockResolvedValue({ data: items, categories: ['Grocery'], page: 1, limit: 50, total: 3, totalPages: 1 });
  vi.mocked(masterApi.addToShop).mockResolvedValue({ data: [{ id: 50, name: 'Tata Salt' }] as never });
});

describe('Add from master list', () => {
  it('shows what you already sell and why a suggestion was not approved; those can’t be picked', async () => {
    renderPage();
    expect(await screen.findByText('In your shop')).toBeTruthy();
    expect(screen.getByText('Not approved: Add the pack size')).toBeTruthy();
    expect((screen.getByLabelText('Pick Parle G 80 g') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByLabelText('Pick Kolhapuri Gul') as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Fix and send again' })).toBeTruthy();
  });

  it('pick an item, type your own prices and stock, and add it', async () => {
    renderPage();
    await userEvent.click(await screen.findByLabelText('Pick Tata Salt 1 kg'));
    await userEvent.click(screen.getByRole('button', { name: 'Add 1 to my shop' }));
    expect(screen.getByText('Enter what you pay for one')).toBeTruthy();
    expect(masterApi.addToShop).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('MRP ₹ — Tata Salt 1 kg'), '28');
    await userEvent.type(screen.getByLabelText('You pay ₹ — Tata Salt 1 kg'), '22');
    await userEvent.type(screen.getByLabelText('You sell ₹ — Tata Salt 1 kg'), '30');
    await userEvent.click(screen.getByRole('button', { name: 'Add 1 to my shop' }));
    expect(screen.getByText('Selling price is more than the MRP ₹28')).toBeTruthy();

    await userEvent.clear(screen.getByLabelText('You sell ₹ — Tata Salt 1 kg'));
    await userEvent.type(screen.getByLabelText('You sell ₹ — Tata Salt 1 kg'), '26');
    await userEvent.clear(screen.getByLabelText('Stock (PIECE) — Tata Salt 1 kg'));
    await userEvent.type(screen.getByLabelText('Stock (PIECE) — Tata Salt 1 kg'), '40');
    await userEvent.click(screen.getByRole('button', { name: 'Add 1 to my shop' }));
    await waitFor(() =>
      expect(masterApi.addToShop).toHaveBeenCalledWith([{ masterProductId: 1, mrp: '28', purchasePrice: '22', sellingPrice: '26', openingStock: '40', minStockThreshold: '0' }])
    );
  });
});

describe('staff who may not see purchase prices', () => {
  it('add an item without a "You pay" box, and nothing asks them for it', async () => {
    cost.visible = false;
    renderPage();
    await userEvent.click(await screen.findByLabelText('Pick Tata Salt 1 kg'));
    expect(screen.queryByLabelText('You pay ₹ — Tata Salt 1 kg')).toBeNull();
    await userEvent.type(screen.getByLabelText('MRP ₹ — Tata Salt 1 kg'), '80');
    await userEvent.type(screen.getByLabelText('You sell ₹ — Tata Salt 1 kg'), '77');
    await userEvent.clear(screen.getByLabelText('Stock (PIECE) — Tata Salt 1 kg'));
    await userEvent.type(screen.getByLabelText('Stock (PIECE) — Tata Salt 1 kg'), '12');
    await userEvent.click(screen.getByRole('button', { name: 'Add 1 to my shop' }));
    expect(screen.queryByText('Enter what you pay for one')).toBeNull();
    await waitFor(() => expect(masterApi.addToShop).toHaveBeenCalledTimes(1));
    expect(vi.mocked(masterApi.addToShop).mock.calls[0][0][0]).not.toHaveProperty('purchasePrice');
    expect(vi.mocked(masterApi.addToShop).mock.calls[0][0][0]).toMatchObject({ mrp: '80', sellingPrice: '77', openingStock: '12' });
  });
});
