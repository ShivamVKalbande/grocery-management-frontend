import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { productsApi } from '../../../features/products/productsApi';
import type { Product } from '../../../features/products/types';
import { perUnitFromTotal, PriceTiersSection } from './PriceTiersSection';

vi.mock('../../../features/products/productsApi', () => ({ productsApi: { setPriceTiers: vi.fn() } }));
const setTiers = vi.mocked(productsApi.setPriceTiers);

const sugar: Product = {
  id: 3, categoryId: null, productCode: 'SUGAR-1KG', name: 'Sugar', description: null, unit: 'KG', mrp: null,
  purchasePrice: '33.00', sellingPrice: '36.00', profitPerUnit: '3.00', marginPercent: '8.3', effectivePrice: '36.00', discountAmount: '0.00',
  appliedDiscount: null, priceTiers: [], minStockThreshold: '5.000', currentStock: '50.000', isLowStock: false, status: 'ACTIVE', isAvailable: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  setTiers.mockResolvedValue(sugar);
});

describe('price by quantity', () => {
  it('the shop’s example: typing ₹356 for 10 KG gives ₹35.60 per KG, and saves just that', async () => {
    const onChanged = vi.fn();
    render(<PriceTiersSection product={sugar} onChanged={onChanged} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add a quantity price' }));
    await userEvent.type(screen.getByLabelText('Slab 1 from quantity'), '10');
    await userEvent.type(screen.getByLabelText('Slab 1 total for that quantity'), '356');
    expect((screen.getByLabelText('Slab 1 price per unit') as HTMLInputElement).value).toBe('35.60');
    expect(screen.getByText(/1 KG ₹36.00 · 10 KG or more: ₹35.60 per KG \(10 KG = ₹356.00\)/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Save quantity prices' }));
    await waitFor(() => expect(setTiers).toHaveBeenCalledWith(3, [{ minQuantity: '10', unitPrice: '35.60' }]));
    expect(onChanged).toHaveBeenCalled();
  });

  it('says so when a total doesn’t divide into whole paise, and won’t save', async () => {
    render(<PriceTiersSection product={sugar} onChanged={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add a quantity price' }));
    await userEvent.type(screen.getByLabelText('Slab 1 from quantity'), '3');
    await userEvent.type(screen.getByLabelText('Slab 1 total for that quantity'), '100');
    expect(screen.getByText(/doesn’t come to whole paise per KG/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save quantity prices' })).toHaveProperty('disabled', true);
  });

  it('refuses two slabs at the same quantity and warns about a slab dearer than the normal price', async () => {
    render(<PriceTiersSection product={{ ...sugar, priceTiers: [{ minQuantity: '10.000', unitPrice: '35.60' }] }} onChanged={() => {}} />);
    expect((screen.getByLabelText('Slab 1 from quantity') as HTMLInputElement).value).toBe('10');
    await userEvent.click(screen.getByRole('button', { name: 'Add a quantity price' }));
    await userEvent.type(screen.getByLabelText('Slab 2 from quantity'), '10');
    await userEvent.type(screen.getByLabelText('Slab 2 price per unit'), '37');
    expect(screen.getAllByText('Two slabs start at this quantity')).toHaveLength(2);
    await userEvent.clear(screen.getByLabelText('Slab 2 from quantity'));
    await userEvent.type(screen.getByLabelText('Slab 2 from quantity'), '50');
    expect(screen.getByText(/more than the normal price per KG/)).toBeTruthy();
  });

  it('removing every slab saves an empty list', async () => {
    render(<PriceTiersSection product={{ ...sugar, priceTiers: [{ minQuantity: '10.000', unitPrice: '35.60' }] }} onChanged={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save quantity prices' }));
    await waitFor(() => expect(setTiers).toHaveBeenCalledWith(3, []));
  });
});

describe('perUnitFromTotal', () => {
  it('only gives a price when the total divides exactly', () => {
    expect(perUnitFromTotal('356', '10')).toBe('35.60');
    expect(perUnitFromTotal('72', '2')).toBe('36.00');
    expect(perUnitFromTotal('17.80', '0.5')).toBe('35.60');
    expect(perUnitFromTotal('100', '3')).toBeNull();
    expect(perUnitFromTotal('abc', '3')).toBeNull();
  });
});
