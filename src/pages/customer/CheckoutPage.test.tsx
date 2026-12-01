import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { store } from '../../app/store';
import { addToCart, clearCart } from '../../features/cart/cartSlice';
import { catalogApi } from '../../features/catalog/catalogApi';
import { ordersApi } from '../../features/orders/ordersApi';
import { shopsApi } from '../../features/shops/shopsApi';
import CheckoutPage from './CheckoutPage';

vi.mock('../../features/catalog/catalogApi', () => ({ catalogApi: { getOne: vi.fn(), list: vi.fn() } }));
vi.mock('../../features/shops/shopsApi', () => ({ shopsApi: { getMine: vi.fn() } }));
vi.mock('../../features/orders/ordersApi', () => ({ ordersApi: { checkout: vi.fn(), quote: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  store.dispatch(clearCart());
  vi.mocked(catalogApi.getOne).mockResolvedValue({
    id: 2, categoryId: null, name: 'Rice', description: null, unit: 'KG', mrp: null,
    sellingPrice: '60.00', effectivePrice: '60.00', discountAmount: '0.00', appliedDiscount: null, inStock: true,
  });
  vi.mocked(ordersApi.quote).mockResolvedValue({
    lines: [{ productId: 2, quantity: '1', name: 'Rice', unit: 'KG', listPrice: '60.00', unitPrice: '60.00', tierMinQuantity: null, discountPerUnit: '0.00', appliedDiscount: null, subtotal: '60.00', discount: '0.00', total: '60.00', problem: null }],
    totals: { subtotal: '60.00', discount: '0.00', total: '60.00' },
    canOrder: true,
  });
  vi.mocked(shopsApi.getMine).mockResolvedValue({ id: 1, name: 'Shiv', shopCode: 'SHIV001', address: null, phone: null, status: 'ACTIVE', onlinePayment: null });
  vi.mocked(ordersApi.checkout).mockResolvedValue({ id: 7, orderNumber: 'SHIV001-ORD-000007' } as never);
});

describe('checkout', () => {
  it('lands on the new order, not on the (now empty) cart', async () => {
    store.dispatch(addToCart({ productId: 2, name: 'Rice', unit: 'KG', quantity: '1' }));
    render(
      <Provider store={store}>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <MemoryRouter initialEntries={['/app/checkout']}>
            <Routes>
              <Route path="/app/checkout" element={<CheckoutPage />} />
              <Route path="/app/cart" element={<p>CART PAGE</p>} />
              <Route path="/app/orders/:id" element={<p>ORDER PAGE</p>} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Place order' }));
    expect(await screen.findByText('ORDER PAGE')).toBeTruthy();
    expect(screen.queryByText('CART PAGE')).toBeNull();
    expect(store.getState().cart.lines).toEqual([]);
    expect(vi.mocked(ordersApi.checkout).mock.calls[0][0]).toEqual({ items: [{ productId: 2, quantity: '1' }], paymentMethod: 'CASH' });
  });

  const renderCheckout = () =>
    render(
      <Provider store={store}>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <MemoryRouter initialEntries={['/app/checkout']}>
            <Routes>
              <Route path="/app/checkout" element={<CheckoutPage />} />
              <Route path="/app/orders/:id" element={<p>ORDER PAGE</p>} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );

  it('offers UPI only when the shop has set up its UPI ID, and sends ONLINE when chosen', async () => {
    vi.mocked(shopsApi.getMine).mockResolvedValue({ id: 1, name: 'Shiv', shopCode: 'SHIV001', address: null, phone: null, status: 'ACTIVE', onlinePayment: 'UPI' });
    store.dispatch(addToCart({ productId: 2, name: 'Rice', unit: 'KG', quantity: '1' }));
    renderCheckout();
    await userEvent.click(await screen.findByRole('radio', { name: /UPI/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Place order' }));
    await screen.findByText('ORDER PAGE');
    expect(vi.mocked(ordersApi.checkout).mock.calls[0][0].paymentMethod).toBe('ONLINE');
  });

  it('shows only cash when the shop takes no online payment', async () => {
    store.dispatch(addToCart({ productId: 2, name: 'Rice', unit: 'KG', quantity: '1' }));
    renderCheckout();
    await screen.findByRole('button', { name: 'Place order' });
    expect(screen.getAllByRole('radio')).toHaveLength(1);
  });
});
