import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shopsApi, type AdminShop } from '../../features/shops/shopsApi';
import { suggestShopCode } from '../../features/shops/validation';
import AdminHomePage from './AdminHomePage';

vi.mock('../../features/shops/shopsApi', () => ({
  shopsApi: { adminList: vi.fn(), platformStats: vi.fn(), adminCreate: vi.fn() },
}));
const adminList = vi.mocked(shopsApi.adminList);
const adminCreate = vi.mocked(shopsApi.adminCreate);

const shop = (over: Partial<AdminShop>): AdminShop => ({
  id: 1,
  name: 'Shiv Grocery Store',
  shopCode: 'SHIV001',
  address: null,
  phone: null,
  status: 'ACTIVE',
  createdAt: '2026-10-01T00:00:00Z',
  owner: { userId: 5, name: 'Shiv Owner', mobile: '9100000001' },
  customerCount: 3,
  teamCount: 2,
  productCount: 10,
  orderCount: 4,
  salesTotal: '540.00',
  lastOrderAt: null,
  ...over,
});

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <AdminHomePage />
      </MemoryRouter>
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  adminList.mockResolvedValue([shop({}), shop({ id: 2, name: 'Ganesh Store', shopCode: 'GANESH01', status: 'INACTIVE' })]);
  vi.mocked(shopsApi.platformStats).mockResolvedValue({ totalShops: 2, activeShops: 1, registeredCustomers: 3, totalOrders: 4, totalSales: '540.00', todaysOrders: 1, todaysSales: '50.00' });
  adminCreate.mockResolvedValue({ shopId: 3, ownerUserId: 9, tempPassword: 'Hq3vNp7c', tempPasswordExpiresAt: '2026-11-25T10:00:00Z' });
});

describe('platform admin: shops', () => {
  it('lists shops with their figures and which ones are switched off', async () => {
    renderPage();
    expect(await screen.findByText('Ganesh Store')).toBeTruthy();
    expect(screen.getAllByText('₹540.00', { selector: 'td' })).toHaveLength(2);
    expect(screen.getAllByText('Switched off').length).toBeGreaterThan(0);
    expect(await screen.findByText('1 active')).toBeTruthy();
  });

  it('filters by status and passes the search through', async () => {
    renderPage();
    await screen.findByText('Ganesh Store');
    await userEvent.click(screen.getByRole('button', { name: 'Switched off' }));
    await waitFor(() => expect(adminList).toHaveBeenLastCalledWith({ q: undefined, status: 'INACTIVE' }));
    await userEvent.type(screen.getByLabelText('Search'), 'gan');
    await waitFor(() => expect(adminList).toHaveBeenLastCalledWith({ q: 'gan', status: 'INACTIVE' }));
  });

  it('creates a shop, suggesting a code from the name and sending exactly what was entered', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Create shop' }));
    await userEvent.type(screen.getByLabelText('Shop name'), 'Sai Grocery Store');
    expect((screen.getByLabelText('Shop code') as HTMLInputElement).value).toBe('SAIGROCERY');
    await userEvent.clear(screen.getByLabelText('Shop code'));
    await userEvent.type(screen.getByLabelText('Shop code'), 'sai01');
    await userEvent.type(screen.getByLabelText('Owner’s name'), 'Sai Owner');
    await userEvent.type(screen.getByLabelText('Owner’s mobile number'), '9100000003');
    expect(screen.queryByLabelText('Password')).toBeNull();
    const buttons = screen.getAllByRole('button', { name: 'Create shop' });
    await userEvent.click(buttons[buttons.length - 1]);
    await waitFor(() => expect(adminCreate).toHaveBeenCalledTimes(1));
    expect(adminCreate.mock.calls[0][0]).toEqual({
      shopName: 'Sai Grocery Store',
      shopCode: 'SAI01',
      address: undefined,
      phone: undefined,
      ownerName: 'Sai Owner',
      ownerMobile: '9100000003',
    });
    // The owner's temporary password is shown once, before going to the shop.
    expect((await screen.findByTestId('temp-password')).textContent).toBe('Hq3vNp7c');
    expect(screen.getByRole('button', { name: 'Go to the shop' })).toBeTruthy();
  });

});

describe('suggestShopCode', () => {
  it('drops filler words and anything that isn’t a letter or digit', () => {
    expect(suggestShopCode('Shiv Grocery Store')).toBe('SHIVGROCERY');
    expect(suggestShopCode('The Sai & Sons Shop')).toBe('SAISONS');
  });
});
