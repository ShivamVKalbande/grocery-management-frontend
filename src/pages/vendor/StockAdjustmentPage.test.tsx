import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categoriesApi } from '../../features/categories/categoriesApi';
import { inventoryApi } from '../../features/inventory/inventoryApi';
import { productsApi } from '../../features/products/productsApi';
import type { Product } from '../../features/products/types';
import StockAdjustmentPage from './StockAdjustmentPage';

vi.mock('../../features/products/productsApi', () => ({ productsApi: { list: vi.fn() } }));
vi.mock('../../features/categories/categoriesApi', () => ({ categoriesApi: { list: vi.fn() } }));
vi.mock('../../features/inventory/inventoryApi', () => ({ inventoryApi: { count: vi.fn() } }));

const product = (id: number, name: string, unit: string, currentStock: string, nameMr: string | null = null) =>
  ({ id, name, nameMr, nameHi: null, unit, currentStock, productCode: name.toUpperCase(), categoryId: 1 }) as unknown as Product;
const products = [product(1, 'Sugar', 'KG', '100.000', 'साखर'), product(2, 'Soap', 'PIECE', '12.000'), product(3, 'Salt', 'KG', '20.000')];

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <StockAdjustmentPage />
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(productsApi.list).mockResolvedValue({ data: products, page: 1, limit: 100, total: 3, totalPages: 1 });
  vi.mocked(categoriesApi.list).mockResolvedValue([]);
  vi.mocked(inventoryApi.count).mockResolvedValue({ changed: [{ productId: 1, name: 'Sugar', before: '100.000', after: '99.850', change: '-0.150' }], unchanged: 1 });
});

describe('Stock adjustment', () => {
  it('sends only the products whose count differs, with the reason', async () => {
    renderPage();
    await userEvent.type(await screen.findByLabelText('Actually have of Sugar'), '99.85');
    expect(screen.getByText('−0.15 KG')).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Actually have of Salt'), '20'); // same as the system: not a change
    expect(screen.getByText('No change')).toBeTruthy();
    // A ready-made reason, shown in English, Hindi and Marathi; the English text is what's saved.
    await userEvent.selectOptions(screen.getByLabelText('Reason'), 'Weighing difference');
    expect(screen.getByRole('option', { name: 'Weighing difference · तौल में फ़र्क · वजनातील फरक' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 change' }));
    await waitFor(() => expect(inventoryApi.count).toHaveBeenCalledWith([{ productId: 1, countedStock: '99.85' }], 'Weighing difference'));
    expect((await screen.findByRole('status')).textContent).toContain('Sugar: 100 → 99.85');
  });

  it('"Other" lets them write their own reason', async () => {
    renderPage();
    await userEvent.type(await screen.findByLabelText('Actually have of Sugar'), '99');
    await userEvent.selectOptions(screen.getByLabelText('Reason'), '__other__');
    await userEvent.type(screen.getByLabelText('Your reason'), 'Diwali puja offering');
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 change' }));
    await waitFor(() => expect(inventoryApi.count).toHaveBeenCalledWith([{ productId: 1, countedStock: '99' }], 'Diwali puja offering'));
  });

  it('finds products by their Marathi name and refuses a bad number', async () => {
    renderPage();
    await screen.findByText('Soap');
    await userEvent.type(screen.getByLabelText('Find a product'), 'साखर');
    expect(screen.queryByText('Soap')).toBeNull();
    await userEvent.type(screen.getByLabelText('Actually have of Sugar'), '9..5');
    expect(screen.getByText('Check the number')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Nothing to save' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('has nothing to save until a number is typed', async () => {
    renderPage();
    await screen.findByText('Soap');
    expect((screen.getByRole('button', { name: 'Nothing to save' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
