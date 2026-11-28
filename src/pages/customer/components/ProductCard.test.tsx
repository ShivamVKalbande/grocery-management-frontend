import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it } from 'vitest';
import { store } from '../../../app/store';
import { loggedOut, sessionEstablished } from '../../../features/auth/authSlice';
import type { CatalogProduct } from '../../../features/catalog/types';
import { ProductCard } from './ProductCard';

const base: CatalogProduct = {
  id: 2, categoryId: 1, name: 'Sugar', description: null, unit: 'KG', mrp: null,
  sellingPrice: '50.00', effectivePrice: '42.50', discountAmount: '7.50',
  appliedDiscount: { id: 1, type: 'PERCENT', value: '15.00' }, inStock: true,
};
const renderCard = (p: CatalogProduct) => render(<Provider store={store}><ProductCard product={p} /></Provider>);

beforeEach(() => {
  localStorage.clear();
  store.dispatch(loggedOut());
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  store.dispatch(sessionEstablished({ accessToken: `${b64({ alg: 'none' })}.${b64({ userId: 1, role: 'CUSTOMER', shopId: 1, customerId: 1, iat: 0, exp: 9999999999 })}.x`, refreshToken: 'r' }));
});

describe('ProductCard', () => {
  it('shows the discounted price prominently with the original struck through, and the offer badge', () => {
    renderCard(base);
    expect(screen.getByText('15% off')).toBeTruthy(); // value "15.00" is shown as 15, not 15.00
    expect(screen.getByText('₹42.50')).toBeTruthy();
    expect(screen.getByText('₹50.00')).toBeTruthy();
  });

  it('adds to the cart, then swaps the button for a quantity stepper', async () => {
    renderCard(base);
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
    expect(store.getState().cart.lines).toEqual([{ productId: 2, name: 'Sugar', unit: 'KG', quantity: '1' }]);
    expect(screen.queryByRole('button', { name: 'Add to cart' })).toBeNull();
    expect(screen.getByLabelText('Quantity in KG')).toBeTruthy();
  });

  it('tells the customer how much is left, and warns when only a few are left', () => {
    const { unmount } = renderCard({ ...base, unit: 'PIECE', stockLeft: '10', fewLeft: false });
    expect(screen.getByText(/left/).textContent).toBe('10 left');
    unmount();
    renderCard({ ...base, stockLeft: '2.5', fewLeft: true });
    expect(screen.getByText(/left/).textContent).toBe('Only 2.5 KG left');
  });

  it('offers no way to add an out-of-stock product', () => {
    renderCard({ ...base, inStock: false });
    expect(screen.getByText('Out of stock')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add to cart' })).toBeNull();
  });

  it('one card for all sizes: the chosen size sets the price and goes into the cart by its own id', async () => {
    const plain = { ...base, appliedDiscount: null, discountAmount: '0.00', unit: 'PIECE' as const, name: 'Lux Soap', groupId: 10 };
    const s100 = { ...plain, id: 10, sizeLabel: '100 g', mrp: '35.00', sellingPrice: '33.00', effectivePrice: '33.00', stockLeft: '24' };
    const s200 = { ...plain, id: 11, sizeLabel: '200 g', mrp: '65.00', sellingPrice: '62.00', effectivePrice: '62.00', stockLeft: '12' };
    const pack = { ...plain, id: 12, sizeLabel: 'Pack of 4', sellingPrice: '125.00', effectivePrice: '125.00', inStock: false };
    renderCard({ ...s100, sizes: [s100, s200, pack] });

    expect(screen.getByRole('radio', { name: '100 g' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('₹33.00')).toBeTruthy();
    await userEvent.click(screen.getByRole('radio', { name: '200 g' }));
    expect(screen.getByText('₹62.00')).toBeTruthy();
    expect(screen.getByText(/12/).textContent).toContain('12');
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
    expect(store.getState().cart.lines.find((l) => l.productId === 11)).toMatchObject({ name: 'Lux Soap 200 g', quantity: '1' });

    await userEvent.click(screen.getByRole('radio', { name: 'Pack of 4' }));
    expect(screen.getByText('Out of stock')).toBeTruthy();
  });
});
