import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { store } from '../../app/store';
import { authApi } from '../../features/auth/authApi';
import LoginPage from './LoginPage';

vi.mock('../../features/auth/authApi', async (orig) => ({
  ...(await orig<typeof import('../../features/auth/authApi')>()),
  authApi: { login: vi.fn(), setPassword: vi.fn(), registerCustomer: vi.fn() },
}));

// A token the app can read (the server signs real ones; the app only reads the claims).
const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const tokenFor = (role: string) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ userId: 5, role, shopId: 1, customerId: 9, exp: Math.floor(Date.now() / 1000) + 900 })}.sig`;

const renderLogin = () =>
  render(
    <Provider store={store}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/shop" element={<div>CUSTOMER HOME</div>} />
            <Route path="*" element={<div>SOMEWHERE ELSE</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>
  );

const signIn = async () => {
  await userEvent.type(screen.getByLabelText('Mobile number'), '9822000001');
  await userEvent.type(screen.getByLabelText('Password'), 'Kp7xQm2a');
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(authApi.login).mockResolvedValue({ mustChangePassword: true, setPasswordToken: 'step-token-123', name: 'Rahul Patil' });
  vi.mocked(authApi.setPassword).mockResolvedValue({ accessToken: tokenFor('CUSTOMER'), refreshToken: 'r' });
});

describe('first sign-in with a temporary password', () => {
  it('asks for a new password before going in, then signs in', async () => {
    renderLogin();
    await signIn();
    expect(await screen.findByText('Welcome, Rahul Patil')).toBeTruthy();
    await userEvent.type(screen.getByLabelText('New password'), 'rahul2026');
    await userEvent.type(screen.getByLabelText('Type it again'), 'rahul2026');
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    await waitFor(() => expect(authApi.setPassword).toHaveBeenCalledWith('step-token-123', 'rahul2026'));
    expect(await screen.findByText(/HOME|SOMEWHERE ELSE/)).toBeTruthy();
  });

  it('won\'t continue if the two passwords differ or are too short', async () => {
    renderLogin();
    await signIn();
    await screen.findByText('Welcome, Rahul Patil');
    await userEvent.type(screen.getByLabelText('New password'), 'rahul2026');
    await userEvent.type(screen.getByLabelText('Type it again'), 'rahul2027');
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    expect(screen.getByText('The two passwords are not the same')).toBeTruthy();
    await userEvent.clear(screen.getByLabelText('New password'));
    await userEvent.type(screen.getByLabelText('New password'), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    expect(screen.getByText('At least 6 characters')).toBeTruthy();
    expect(authApi.setPassword).not.toHaveBeenCalled();
  });
});
