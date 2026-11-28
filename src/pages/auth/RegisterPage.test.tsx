import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { store } from '../../app/store';
import { shopsApi } from '../../features/shops/shopsApi';
import RegisterPage from './RegisterPage';

vi.mock('../../features/shops/shopsApi', () => ({ shopsApi: { getPublic: vi.fn(), listPublic: vi.fn() } }));
const getPublic = vi.mocked(shopsApi.getPublic);
const shiv = { name: 'Shiv Grocery Store', shopCode: 'SHIV001', address: 'Station Road', phone: null };

const notFound = () => {
  const err = new AxiosError('Not found', '404', undefined, undefined, { status: 404, statusText: 'Not Found', data: {}, headers: {}, config: { headers: new AxiosHeaders() } });
  return Promise.reject(err);
};

const renderAt = (path: string) =>
  render(
    <Provider store={store}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/shop/:shopCode/register" element={<RegisterPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>
  );

beforeEach(() => vi.clearAllMocks());

describe('customer registration never offers a list of shops', () => {
  it('a shop’s own link goes straight to that shop', async () => {
    getPublic.mockResolvedValue(shiv);
    renderAt('/shop/shiv001/register');
    expect(await screen.findByText('Shiv Grocery Store')).toBeTruthy();
    expect(getPublic).toHaveBeenCalledWith('SHIV001');
    expect(screen.getByLabelText('Your name')).toBeTruthy();
    expect(shopsApi.listPublic).not.toHaveBeenCalled();
  });

  it('the older ?shop= link still works', async () => {
    getPublic.mockResolvedValue(shiv);
    renderAt('/register?shop=SHIV001');
    expect(await screen.findByText('Registering with')).toBeTruthy();
  });

  it('without a link, asks for the shop code and only shows the form once a shop is found', async () => {
    getPublic.mockImplementation((code) => (code === 'SHIV001' ? Promise.resolve(shiv) : notFound()));
    renderAt('/register');
    expect(screen.queryByLabelText('Your name')).toBeNull();

    await userEvent.type(screen.getByLabelText('Shop code'), 'nope1');
    await userEvent.click(screen.getByRole('button', { name: 'Find my shop' }));
    expect(await screen.findByText(/No open shop has the code/)).toBeTruthy();
    expect(screen.queryByLabelText('Your name')).toBeNull();

    await userEvent.clear(screen.getByLabelText('Shop code'));
    await userEvent.type(screen.getByLabelText('Shop code'), 'shiv001');
    await userEvent.click(screen.getByRole('button', { name: 'Find my shop' }));
    expect(await screen.findByText('Shiv Grocery Store')).toBeTruthy();
    expect(screen.getByLabelText('Your name')).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: /Not your shop/ }));
    expect(screen.getByLabelText('Shop code')).toBeTruthy();
    expect(screen.queryByLabelText('Your name')).toBeNull();
  });
});
