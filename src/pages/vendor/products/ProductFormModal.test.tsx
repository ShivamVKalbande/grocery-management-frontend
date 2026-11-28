import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { productsApi } from '../../../features/products/productsApi';
import type { Product } from '../../../features/products/types';
import { ProductFormModal } from './ProductFormModal';

// Owner/manager by default; a test can switch to staff who may not see purchase prices.
const cost = vi.hoisted(() => ({ visible: true }));
vi.mock('../../../hooks/useCanSeeCosts', () => ({ useCanSeeCosts: () => cost.visible }));

vi.mock('../../../features/products/productsApi', () => ({
  productsApi: { create: vi.fn(), update: vi.fn(), addDiscount: vi.fn(), removeDiscount: vi.fn(), getOne: vi.fn(), setPriceTiers: vi.fn() },
}));
const create = vi.mocked(productsApi.create);
const update = vi.mocked(productsApi.update);

const renderModal = (product: Product | null, categories: { id: number; name: string }[] = []) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <ProductFormModal product={product} categories={categories as never} onClose={() => {}} />
    </QueryClientProvider>
  );

const oldProduct: Product = {
  id: 7, categoryId: null, productCode: 'OLD-1', name: 'Old Item', description: null, unit: 'KG', mrp: null,
  purchasePrice: null, sellingPrice: '30.00', profitPerUnit: null, marginPercent: null, effectivePrice: '30.00', discountAmount: '0.00',
  appliedDiscount: null, minStockThreshold: '0.000', currentStock: '5.000', isLowStock: false, status: 'ACTIVE', isAvailable: true, priceTiers: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  cost.visible = true;
  create.mockResolvedValue(oldProduct);
  vi.mocked(productsApi.getOne).mockResolvedValue(oldProduct);
  update.mockResolvedValue(oldProduct);
});

describe('adding a product', () => {
  it('will not save without a purchase price, because profit could never be worked out', async () => {
    renderModal(null);
    await userEvent.type(screen.getByLabelText('Product code'), 'SUG-1');
    await userEvent.type(screen.getByLabelText('Name (English)'), 'Sugar');
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '50');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    expect(await screen.findByText('Enter what you pay for it')).toBeTruthy();
    expect(create).not.toHaveBeenCalled();
  });

  it('shows the profit per unit as you type, and warns when you would sell at a loss', async () => {
    renderModal(null);
    await userEvent.type(screen.getByLabelText(/Purchase price/), '40');
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '50');
    expect(screen.getByText(/^Profit/).textContent).toBe('Profit ₹10.00 per kg (20.0% of the selling price)');

    await userEvent.clear(screen.getByLabelText('Selling price (₹)'));
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '30');
    expect(screen.getByText(/Selling below the purchase price/).textContent).toContain('you lose ₹10.00 per kg');
  });

  it('sends the purchase price along with the rest', async () => {
    renderModal(null);
    await userEvent.type(screen.getByLabelText('Product code'), 'SUG-1');
    await userEvent.type(screen.getByLabelText('Name (English)'), 'Sugar');
    await userEvent.type(screen.getByLabelText(/Purchase price/), '40');
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '50');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0]).toMatchObject({ productCode: 'SUG-1', name: 'Sugar', unit: 'KG', purchasePrice: '40', sellingPrice: '50' });
    // Names in other languages are optional: empty ones are sent as null.
    expect(create.mock.calls[0][0]).toMatchObject({ nameHi: null, nameMr: null, keywords: null });
  });

  it('the grouped layout still sends every field, category and unit included', async () => {
    renderModal(null, [{ id: 7, name: 'Grocery' }]);
    expect(screen.getByRole('group', { name: 'Names' })).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Product code'), 'RICE-1');
    await userEvent.selectOptions(screen.getByLabelText('Unit'), 'PIECE');
    await userEvent.selectOptions(screen.getByLabelText('Category (optional)'), '7');
    await userEvent.type(screen.getByLabelText('Name (English)'), 'Rice');
    await userEvent.type(screen.getByLabelText(/Purchase price/), '50');
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '60');
    await userEvent.clear(screen.getByLabelText('Opening stock'));
    await userEvent.type(screen.getByLabelText('Opening stock'), '12');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0]).toMatchObject({ productCode: 'RICE-1', unit: 'PIECE', categoryId: 7, openingStock: '12' });
  });

  it('MRP: optional, shown to the customer with the saving, and your price can’t be above it', async () => {
    renderModal(null);
    await userEvent.type(screen.getByLabelText('Product code'), 'COLG-1');
    await userEvent.type(screen.getByLabelText('Name (English)'), 'Colgate');
    await userEvent.type(screen.getByLabelText(/MRP/), '62');
    await userEvent.type(screen.getByLabelText(/Purchase price/), '52');
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '65');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    expect(await screen.findByText("Your price can't be more than the MRP")).toBeTruthy();
    expect(create).not.toHaveBeenCalled();
    await userEvent.clear(screen.getByLabelText('Selling price (₹)'));
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '60');
    expect(screen.getByText(/they save/).textContent).toMatch(/₹2.00 \(3%\)/);
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0]).toMatchObject({ mrp: '62', sellingPrice: '60' });
  });

  it('sends the Marathi and Hindi names and the other search words', async () => {
    renderModal(null);
    await userEvent.type(screen.getByLabelText('Product code'), 'SUG-2');
    await userEvent.type(screen.getByLabelText('Name (English)'), 'Sugar');
    await userEvent.type(screen.getByLabelText(/Name in Marathi/), 'साखर');
    await userEvent.type(screen.getByLabelText(/Name in Hindi/), 'चीनी');
    await userEvent.type(screen.getByLabelText(/Other words customers use/), 'cheeni, शक्कर');
    await userEvent.type(screen.getByLabelText(/Purchase price/), '33');
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '36');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0]).toMatchObject({ nameMr: 'साखर', nameHi: 'चीनी', keywords: 'cheeni, शक्कर' });
  });
});

describe('editing a product', () => {
  it('keeps quantity prices and the offer on their own tab, so the details form stays short', async () => {
    renderModal(oldProduct);
    expect(screen.queryByText('Price by quantity')).toBeNull();
    await userEvent.click(screen.getByRole('tab', { name: 'Quantity prices & offer' }));
    expect(screen.getByText('Price by quantity')).toBeTruthy();
    expect(screen.getByText('Offer for all customers')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
    await userEvent.click(screen.getByRole('tab', { name: 'Details' }));
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy();
  });
});

describe('editing an older product that has no purchase price', () => {
  it('shows the field empty and insists on it before saving', async () => {
    renderModal(oldProduct);
    expect((screen.getByLabelText(/Purchase price/) as HTMLInputElement).value).toBe('');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Enter what you pay for it')).toBeTruthy();
    expect(update).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText(/Purchase price/), '24');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][1]).toMatchObject({ purchasePrice: '24', sellingPrice: '30.00' });
  });
});

describe('staff who may not see purchase prices', () => {
  it('get no purchase price box or profit line, and send no purchase price', async () => {
    cost.visible = false;
    renderModal(null);
    expect(screen.queryByLabelText(/Purchase price/)).toBeNull();
    expect(screen.getByText(/owner or a manager fills in the purchase price/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Product code'), 'SUG-1');
    await userEvent.type(screen.getByLabelText('Name (English)'), 'Sugar');
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '50');
    expect(screen.queryByText(/^Profit/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0]).not.toHaveProperty('purchasePrice');
  });

  it('can edit a product without seeing or sending its purchase price', async () => {
    cost.visible = false;
    renderModal({ ...oldProduct, purchasePrice: null });
    expect(screen.queryByLabelText(/Purchase price/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /Save/ }));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][1]).not.toHaveProperty('purchasePrice');
  });
});
