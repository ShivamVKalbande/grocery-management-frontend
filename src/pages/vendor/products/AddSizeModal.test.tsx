import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { productsApi } from '../../../features/products/productsApi';
import type { Product } from '../../../features/products/types';
import { AddSizeModal } from './AddSizeModal';

// Owner/manager by default; a test can switch to staff who may not see purchase prices.
const cost = vi.hoisted(() => ({ visible: true }));
vi.mock('../../../hooks/useCanSeeCosts', () => ({ useCanSeeCosts: () => cost.visible }));

vi.mock('../../../features/products/productsApi', () => ({ productsApi: { create: vi.fn() } }));
const lux = { id: 5, name: 'Lux Soap', productCode: 'LUX', unit: 'PIECE', sizeLabel: null, sizeOf: null } as unknown as Product;
const renderModal = (main: Product, onClose = vi.fn()) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AddSizeModal main={main} onClose={onClose} />
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  cost.visible = true;
  vi.mocked(productsApi.create).mockResolvedValue({} as Product);
});

describe('Add a size', () => {
  it('asks the size of the one you have first, suggests a code, and sends a size of the main product', async () => {
    const onClose = vi.fn();
    renderModal(lux, onClose);
    await userEvent.click(screen.getByRole('button', { name: 'Add size' }));
    expect(screen.getByText(/Enter the size of the Lux Soap you already have/)).toBeTruthy();
    expect(productsApi.create).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Size of the Lux Soap you already have'), '100 g');
    await userEvent.type(screen.getByLabelText('New size'), 'Pack of 4');
    expect((screen.getByLabelText('Product code') as HTMLInputElement).value).toBe('LUX-PACK-OF-4');
    await userEvent.type(screen.getByLabelText('MRP (₹)'), '135');
    await userEvent.type(screen.getByLabelText('Purchase price (₹)'), '110');
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '140');
    await userEvent.click(screen.getByRole('button', { name: 'Add size' }));
    expect(screen.getByText('More than the MRP ₹135')).toBeTruthy();
    await userEvent.clear(screen.getByLabelText('Selling price (₹)'));
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '125');
    await userEvent.click(screen.getByRole('button', { name: 'Add size' }));
    await waitFor(() =>
      expect(productsApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ sizeOf: 5, mainSizeLabel: '100 g', sizeLabel: 'Pack of 4', productCode: 'LUX-PACK-OF-4', sellingPrice: '125', mrp: '135', unit: 'PIECE' })
      )
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('doesn’t ask again once the product has a size', async () => {
    renderModal({ ...lux, sizeLabel: '100 g' } as Product);
    expect(screen.queryByLabelText(/you already have/)).toBeNull();
  });
});

describe('staff who may not see purchase prices', () => {
  it('add a size without a purchase price box, and it saves', async () => {
    cost.visible = false;
    renderModal(lux, vi.fn());
    expect(screen.queryByLabelText('Purchase price (₹)')).toBeNull();
    await userEvent.type(screen.getByLabelText('Size of the Lux Soap you already have'), '100 g');
    await userEvent.type(screen.getByLabelText('New size'), '200 g');
    await userEvent.type(screen.getByLabelText('Selling price (₹)'), '62');
    await userEvent.click(screen.getByRole('button', { name: 'Add size' }));
    await waitFor(() => expect(productsApi.create).toHaveBeenCalledTimes(1));
    expect(vi.mocked(productsApi.create).mock.calls[0][0]).not.toHaveProperty('purchasePrice');
  });
});
