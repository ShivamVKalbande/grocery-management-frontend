import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ImportResult } from '../../../features/products/importTypes';
import { looksMangled } from '../../../features/products/importTypes';
import { productsApi } from '../../../features/products/productsApi';
import { ImportProductsModal } from './ImportProductsModal';

vi.mock('../../../features/products/productsApi', () => ({ productsApi: { importCsv: vi.fn(), exportCsv: vi.fn() } }));
const importCsv = vi.mocked(productsApi.importCsv);

const result = (over: Partial<ImportResult> = {}): ImportResult => ({
  applied: false,
  ok: true,
  headerErrors: [],
  summary: { rows: 3, create: 2, update: 1, unchanged: 0, errors: 0, newCategories: ['Staples'] },
  rows: [
    { line: 2, productCode: 'SUGAR-LOOSE', name: 'Sugar', action: 'CREATE', changes: [], errors: [], warnings: [] },
    { line: 3, productCode: 'RICE-KOLAM', name: 'Kolam Rice', action: 'CREATE', changes: [], errors: [], warnings: [] },
    { line: 4, productCode: 'COLG-100G', name: 'Colgate', action: 'UPDATE', changes: ['mrp', 'selling_price'], errors: [], warnings: ['opening_stock is ignored for an existing product; use Inventory to change stock'] },
  ],
  ...over,
});
const csvFile = (text: string) => new File([text], 'products.csv', { type: 'text/csv' });
const renderModal = (onClose = vi.fn()) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ImportProductsModal onClose={onClose} />
    </QueryClientProvider>
  );
  return onClose;
};

beforeEach(() => vi.clearAllMocks());

describe('import products', () => {
  it('checks the file first, shows what will happen, and imports only when asked', async () => {
    importCsv.mockResolvedValueOnce(result()).mockResolvedValueOnce(result({ applied: true }));
    const onClose = renderModal();
    await userEvent.upload(screen.getByLabelText('CSV file to import'), csvFile('product_code,name\nSUGAR-LOOSE,Sugar'));
    expect(await screen.findByText('2 new')).toBeTruthy();
    expect(importCsv).toHaveBeenLastCalledWith('product_code,name\nSUGAR-LOOSE,Sugar', false);
    expect(screen.getByText('mrp, selling_price')).toBeTruthy();
    expect(screen.getByText(/opening_stock is ignored/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Import 3 products' }));
    await waitFor(() => expect(importCsv).toHaveBeenLastCalledWith('product_code,name\nSUGAR-LOOSE,Sugar', true));
    expect(onClose).toHaveBeenCalled();
  });

  it('won’t import while any row has a problem, and can show just those rows', async () => {
    importCsv.mockResolvedValue(
      result({
        ok: false,
        summary: { rows: 2, create: 1, update: 0, unchanged: 0, errors: 1, newCategories: [] },
        rows: [
          { line: 2, productCode: 'A', name: 'Fine', action: 'CREATE', changes: [], errors: [], warnings: [] },
          { line: 3, productCode: 'B', name: 'Bad', action: 'ERROR', changes: [], errors: ['selling_price is more than the MRP'], warnings: [] },
        ],
      })
    );
    renderModal();
    await userEvent.upload(screen.getByLabelText('CSV file to import'), csvFile('x'));
    expect(await screen.findByText('selling_price is more than the MRP')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Import 1 product' })).toHaveProperty('disabled', true);
    await userEvent.click(screen.getByLabelText('Show only rows with problems or notes'));
    expect(screen.queryByText('Fine')).toBeNull();
    expect(screen.getByText('Bad')).toBeTruthy();
  });

  it('spots a file Excel saved without UTF-8', () => {
    expect(looksMangled('SUGAR,Sugar,?????,????')).toBe(true);
    expect(looksMangled('SUGAR,Sugar,साखर,चीनी')).toBe(false);
  });
});
