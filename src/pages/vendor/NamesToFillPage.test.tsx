import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { productsApi } from '../../features/products/productsApi';
import { shopsApi } from '../../features/shops/shopsApi';
import { NameLanguagePicker } from '../../features/names/NameLanguagePicker';
import NamesToFillPage from './NamesToFillPage';

vi.mock('../../features/products/productsApi', () => ({ productsApi: { missingNames: vi.fn(), update: vi.fn() } }));
vi.mock('../../features/shops/shopsApi', () => ({ shopsApi: { getMine: vi.fn(), setMyNames: vi.fn() } }));

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(productsApi.update).mockResolvedValue({} as never);
});

describe('Names to fill in', () => {
  it("asks only for the shop's languages and saves the names typed", async () => {
    vi.mocked(productsApi.missingNames).mockResolvedValue({ languages: ['mr'], total: 1, data: [{ id: 4, name: 'Loose Poha', nameHi: null, nameMr: null, category: 'Grocery' }] });
    wrap(<NamesToFillPage />);
    const mr = await screen.findByLabelText('Marathi name');
    expect(screen.queryByLabelText('Hindi name')).toBeNull();
    const save = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    await userEvent.type(mr, 'पोहे');
    await userEvent.click(save);
    await waitFor(() => expect(productsApi.update).toHaveBeenCalledWith(4, { nameMr: 'पोहे' }));
  });

  it('says so when the shop shows English only', async () => {
    vi.mocked(productsApi.missingNames).mockResolvedValue({ languages: [], total: 0, data: [] });
    wrap(<NamesToFillPage />);
    expect(await screen.findByText(/English only/)).toBeTruthy();
  });
});

describe('Product names in (your own choice)', () => {
  it("shows the shop's choice, saves your own, and can go back", async () => {
    vi.mocked(shopsApi.getMine).mockResolvedValue({
      id: 1, name: 'Shiv', shopCode: 'SHIV001', address: null, phone: null, status: 'ACTIVE',
      nameLanguage: 'mr', secondNameLanguage: 'en', names: { main: 'mr', second: 'en', ownChoice: false },
    });
    vi.mocked(shopsApi.setMyNames).mockResolvedValue({ main: 'hi', second: 'none', ownChoice: true });
    wrap(<NameLanguagePicker />);
    const select = (await screen.findByLabelText('Product names in')) as HTMLSelectElement;
    expect(select.selectedOptions[0].textContent).toBe('Shop’s choice (मराठी + English)');
    await userEvent.selectOptions(select, 'hi-none');
    await waitFor(() => expect(shopsApi.setMyNames).toHaveBeenCalledWith({ main: 'hi', second: 'none' }));
    await waitFor(() => expect(select.value).toBe('hi-none'));
    vi.mocked(shopsApi.setMyNames).mockResolvedValue({ main: 'mr', second: 'en', ownChoice: false });
    await userEvent.selectOptions(select, 'shop');
    await waitFor(() => expect(shopsApi.setMyNames).toHaveBeenLastCalledWith({ followShop: true }));
  });
});
