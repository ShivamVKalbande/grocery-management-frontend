import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { customersListApi } from '../../features/customers/customersApi';
import { ordersApi } from '../../features/orders/ordersApi';
import { productsApi } from '../../features/products/productsApi';
import type { Product } from '../../features/products/types';
import SalePage from './SalePage';

vi.mock('../../features/orders/ordersApi', () => ({ ordersApi: { createCounterSale: vi.fn(), quote: vi.fn() } }));
vi.mock('../../features/products/productsApi', () => ({ productsApi: { list: vi.fn() } }));
vi.mock('../../features/customers/customersApi', () => ({ customersListApi: { lookup: vi.fn(), create: vi.fn() } }));

const sale = vi.mocked(ordersApi.createCounterSale);
const quote = vi.mocked(ordersApi.quote);
const productList = vi.mocked(productsApi.list);
const lookup = vi.mocked(customersListApi.lookup);

const product = (over: Partial<Product>): Product => ({
  id: 2, categoryId: null, productCode: 'SUG', name: 'Sugar', description: null, unit: 'KG', mrp: null,
  purchasePrice: '40.00', sellingPrice: '50.00', profitPerUnit: '5.00', marginPercent: '11.1', effectivePrice: '45.00', discountAmount: '5.00',
  appliedDiscount: { id: 1, type: 'PERCENT', value: '10.00' }, minStockThreshold: '1.000', currentStock: '10.000', isLowStock: false,
  status: 'ACTIVE', isAvailable: true, priceTiers: [], ...over,
});

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <MemoryRouter>
        <SalePage />
      </MemoryRouter>
    </QueryClientProvider>
  );

async function addSugar() {
  await userEvent.type(screen.getByLabelText('Search products'), 'sug');
  await userEvent.click(await screen.findByRole('button', { name: 'Add' }));
}

beforeEach(() => {
  vi.clearAllMocks();
  productList.mockResolvedValue({ data: [product({})], page: 1, limit: 8, total: 1, totalPages: 1 });
  sale.mockResolvedValue({ id: 9, orderNumber: 'SHOP-ORD-000009' } as never);
  // The server's quote for 1 KG of sugar with a 10% offer.
  quote.mockImplementation(async ({ items }) => ({
    lines: items.map((i) => ({ productId: i.productId, quantity: i.quantity, name: 'Sugar', unit: 'KG', listPrice: '50.00', unitPrice: '50.00', tierMinQuantity: null, discountPerUnit: '5.00', appliedDiscount: { id: 1, source: 'OFFER' as const, type: 'PERCENT' as const, value: '10.00' }, subtotal: '50.00', discount: '5.00', total: '45.00', available: '10.000', problem: null })),
    totals: { subtotal: '50.00', discount: '5.00', total: '45.00' },
    canOrder: true,
  }));
});

describe('New sale', () => {
  it('shows the server’s own quote and sends only product ids and quantities', async () => {
    renderPage();
    await addSugar();
    await waitFor(() => expect(screen.getByText('Estimated total').nextSibling?.textContent).toBe('₹45.00'));
    expect(quote).toHaveBeenLastCalledWith({ customerId: undefined, items: [{ productId: 2, quantity: '1' }] });
    expect(screen.getByText('Offer: 10% off')).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Complete sale' }));
    await waitFor(() => expect(sale).toHaveBeenCalledTimes(1));
    // exactly this and nothing else: no prices, no totals, anonymous walk-in (no customerId)
    expect(sale.mock.calls[0][0]).toStrictEqual({ customerId: undefined, items: [{ productId: 2, quantity: '1' }], paidNow: true });
  });

  it('defaults to a completed, paid sale, and switches to a normal order when unticked', async () => {
    renderPage();
    await addSugar();
    expect(screen.getByRole('checkbox')).toHaveProperty('checked', true);
    expect(screen.getByText(/can’t be undone/)).toBeTruthy();

    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Place order' }));
    await waitFor(() => expect(sale).toHaveBeenCalledTimes(1));
    expect(sale.mock.calls[0][0].paidNow).toBe(false);
  });

  it('adding the same product again increases its quantity instead of duplicating the line', async () => {
    renderPage();
    await addSugar();
    await userEvent.type(screen.getByLabelText('Search products'), 'sug');
    await userEvent.click(await screen.findByRole('button', { name: 'Add' }));
    expect(screen.getAllByLabelText('Quantity in KG')).toHaveLength(1);
    expect((screen.getByLabelText('Quantity in KG') as HTMLInputElement).value).toBe('2');
  });

  it('bills a chosen customer by id', async () => {
    lookup.mockResolvedValue([{ id: 31, name: 'Geeta Bai', mobile: null, hasAccount: false }]);
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Choose a customer' }));
    await userEvent.type(screen.getByLabelText('Search by name or mobile'), 'gee');
    await userEvent.click(await screen.findByRole('button', { name: /Geeta Bai/ }));
    expect(screen.getByText('Geeta Bai')).toBeTruthy();

    await addSugar();
    // Priced as Geeta, so her own discount is included in what's shown.
    await waitFor(() => expect(quote).toHaveBeenLastCalledWith({ customerId: 31, items: [{ productId: 2, quantity: '1' }] }));
    await userEvent.click(screen.getByRole('button', { name: 'Complete sale' }));
    await waitFor(() => expect(sale).toHaveBeenCalledTimes(1));
    expect(sale.mock.calls[0][0].customerId).toBe(31);
  });

  it('explains a quantity price and a customer’s discount, and blocks a sale the stock can’t cover', async () => {
    quote.mockResolvedValue({
      lines: [{ productId: 2, quantity: '1', name: 'Sugar', unit: 'KG', listPrice: '36.00', unitPrice: '35.60', tierMinQuantity: '10.000', discountPerUnit: '1.78', appliedDiscount: { id: 4, source: 'CUSTOMER', type: 'PERCENT', value: '5.00' }, subtotal: '356.00', discount: '17.80', total: '338.20', available: '8.000', problem: 'INSUFFICIENT_STOCK' }],
      totals: { subtotal: '356.00', discount: '17.80', total: '338.20' },
      canOrder: false,
    });
    renderPage();
    await addSugar();
    expect(await screen.findByText('Price for 10 KG or more (normally ₹36.00)')).toBeTruthy();
    expect(screen.getByText("Customer's discount: 5% off")).toBeTruthy();
    expect(screen.getByText('Only 8.000 in stock')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Complete sale' })).toHaveProperty('disabled', true);
  });

  it('will not offer to add something that is out of stock', async () => {
    productList.mockResolvedValue({ data: [product({ currentStock: '0.000' })], page: 1, limit: 8, total: 1, totalPages: 1 });
    renderPage();
    await userEvent.type(screen.getByLabelText('Search products'), 'sug');
    expect(await screen.findByText('Out of stock')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add' })).toHaveProperty('disabled', true);
  });

  it('shows nothing to submit until something is on the bill', () => {
    renderPage();
    expect(screen.getByText('Nothing added yet.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Complete sale' })).toBeNull();
  });
});
