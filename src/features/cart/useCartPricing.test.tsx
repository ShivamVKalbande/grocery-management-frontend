import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { store } from '../../app/store';
import { loggedOut, sessionEstablished } from '../auth/authSlice';
import { ordersApi } from '../orders/ordersApi';
import type { Quote } from '../orders/types';
import { addToCart } from './cartSlice';
import { describeQuotedLine } from './priceNotes';
import { useCartPricing } from './useCartPricing';

vi.mock('../orders/ordersApi', () => ({ ordersApi: { quote: vi.fn() } }));
const quote = vi.mocked(ordersApi.quote);

const token = () => {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  return `${b64({ alg: 'none' })}.${b64({ userId: 1, role: 'CUSTOMER', shopId: 1, customerId: 1, iat: 0, exp: 9999999999 })}.x`;
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <Provider store={store}>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
  </Provider>
);

// Shaped like a real POST /orders/quote response: 10 KG of sugar at the 10 KG price with the customer's 5%.
const sugarQuote: Quote = {
  lines: [
    { productId: 2, quantity: '10.000', name: 'Sugar', unit: 'KG', listPrice: '36.00', unitPrice: '35.60', tierMinQuantity: '10.000', discountPerUnit: '1.78', appliedDiscount: { id: 7, source: 'CUSTOMER', type: 'PERCENT', value: '5.00' }, subtotal: '356.00', discount: '17.80', total: '338.20', problem: null },
  ],
  totals: { subtotal: '356.00', discount: '17.80', total: '338.20' },
  canOrder: true,
};

describe('useCartPricing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    store.dispatch(loggedOut());
    store.dispatch(sessionEstablished({ accessToken: token(), refreshToken: 'r' }));
  });

  it('shows exactly what the server quotes and sends only ids and quantities', async () => {
    quote.mockResolvedValue(sugarQuote);
    store.dispatch(addToCart({ productId: 2, name: 'Sugar', unit: 'KG', quantity: '10' }));
    const { result } = renderHook(() => useCartPricing(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(quote).toHaveBeenCalledWith({ items: [{ productId: 2, quantity: '10' }] });
    expect(result.current.totals).toEqual({ subtotal: '356.00', discount: '17.80', total: '338.20' });
    expect(result.current.priced[0]).toMatchObject({ state: 'ok', total: '338.20' });
    expect(result.current.hasProblem).toBe(false);
  });

  it('flags lines without enough stock and vanished products so checkout can be blocked', async () => {
    quote.mockResolvedValue({
      lines: [
        { ...sugarQuote.lines[0], problem: 'INSUFFICIENT_STOCK' },
        { productId: 99, quantity: '1.000', problem: 'UNAVAILABLE' },
      ],
      totals: sugarQuote.totals,
      canOrder: false,
    });
    store.dispatch(addToCart({ productId: 2, name: 'Sugar', unit: 'KG', quantity: '10' }));
    store.dispatch(addToCart({ productId: 99, name: 'Deleted', unit: 'KG', quantity: '1' }));
    const { result } = renderHook(() => useCartPricing(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.priced.map((p) => p.state)).toEqual(['out_of_stock', 'unavailable']);
    expect(result.current.hasProblem).toBe(true);
  });

  it('blocks checkout when the prices can’t be fetched at all', async () => {
    quote.mockRejectedValue(new Error('offline'));
    store.dispatch(addToCart({ productId: 2, name: 'Sugar', unit: 'KG', quantity: '1' }));
    const { result } = renderHook(() => useCartPricing(), { wrapper });
    await waitFor(() => expect(result.current.hasProblem).toBe(true), { timeout: 4000 }); // after its one retry
  });
});

describe('describeQuotedLine', () => {
  it('explains the quantity price and whose discount it is, with the final price per unit', () => {
    expect(describeQuotedLine(sugarQuote.lines[0])).toEqual({
      perUnit: '33.82',
      notes: ['Price for 10 KG or more (normally ₹36.00)', 'Your discount: 5% off'],
    });
  });
});
