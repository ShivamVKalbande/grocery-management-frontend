import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ordersApi } from '../features/orders/ordersApi';
import type { QuotedLine } from '../features/orders/types';
import type { Product } from '../features/products/types';
import { explainLine, PriceCheck } from './PriceCheck';
import { ProductNames } from './ProductNames';

vi.mock('../features/orders/ordersApi', () => ({ ordersApi: { quote: vi.fn() } }));
vi.mock('../features/customers/customersApi', () => ({ customersListApi: { lookup: vi.fn() } }));
vi.mock('../features/products/productsApi', () => ({ productsApi: { list: vi.fn() } }));

const tenKgForRahul: QuotedLine = {
  productId: 3, quantity: '10.000', name: 'Sugar', unit: 'KG', listPrice: '36.00', unitPrice: '35.60', tierMinQuantity: '10.000',
  discountPerUnit: '1.78', appliedDiscount: { id: 9, source: 'CUSTOMER', type: 'PERCENT', value: '5.00' },
  options: [
    { id: 1, source: 'OFFER', type: 'PERCENT', value: '2.00', perUnit: '0.71' },
    { id: 9, source: 'CUSTOMER', type: 'PERCENT', value: '5.00', perUnit: '1.78' },
  ],
  subtotal: '356.00', discount: '17.80', total: '338.20', problem: null,
};

describe('the price, explained in plain words', () => {
  it('walks through quantity price, the discount used, and why the other one isn’t', () => {
    expect(explainLine(tenKgForRahul, 'Rahul', 'KG')).toEqual({
      steps: [
        'Buying 10 KG or more, the price is ₹35.60 per KG (normally ₹36.00).',
        '10 KG × ₹35.60 = ₹356.00.',
        "Rahul's own discount, 5% off: ₹1.78 less per KG, so −₹17.80.",
        "The shop offer (2% off) would save only ₹0.71 per KG, so it isn't used. Only one discount is ever used: the biggest.",
      ],
      pays: '338.20',
    });
  });

  it('says plainly when nothing applies', () => {
    const plain: QuotedLine = { ...tenKgForRahul, quantity: '2.000', unitPrice: '36.00', tierMinQuantity: null, discountPerUnit: '0.00', appliedDiscount: null, options: [], subtotal: '72.00', discount: '0.00', total: '72.00' };
    expect(explainLine(plain, 'Priya', 'KG').steps).toEqual(['The price is ₹36.00 per KG.', '2 KG × ₹36.00 = ₹72.00.', 'No discount applies.']);
  });

  it('on a product’s page, asks the server for the first slab’s quantity straight away', async () => {
    vi.mocked(ordersApi.quote).mockResolvedValue({ lines: [tenKgForRahul], totals: { subtotal: '356.00', discount: '17.80', total: '338.20' }, canOrder: true });
    const sugar = { id: 3, name: 'Sugar', unit: 'KG', priceTiers: [{ minQuantity: '10.000', unitPrice: '35.60' }] } as unknown as Product;
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <PriceCheck product={sugar} />
      </QueryClientProvider>
    );
    expect((screen.getByLabelText('Price check quantity') as HTMLInputElement).value).toBe('10');
    expect(await screen.findByText('₹338.20')).toBeTruthy();
    expect(vi.mocked(ordersApi.quote)).toHaveBeenCalledWith({ customerId: undefined, items: [{ productId: 3, quantity: '10' }] });
  });
});

describe('product names in three languages', () => {
  it('shows the Marathi and Hindi names under the English one, only when filled in', () => {
    const { container, rerender } = render(<ProductNames name="Sugar" nameMr="साखर" nameHi="चीनी" />);
    expect(container.textContent).toBe('Sugarसाखर · चीनी');
    expect(container.querySelector('[lang="mr"]')?.textContent).toBe('साखर');
    rerender(<ProductNames name="Rice" nameMr={null} nameHi={null} />);
    expect(container.textContent).toBe('Rice');
  });
});
