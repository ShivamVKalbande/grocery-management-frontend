import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { store } from '../app/store';
import { loggedOut, sessionEstablished } from '../features/auth/authSlice';
import type { UserRole } from '../types/auth';
import { ProtectedRoute } from './ProtectedRoute';

function signInAs(role: UserRole) {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  const token = `${b64({ alg: 'none' })}.${b64({ userId: 1, role, shopId: 1, iat: 0, exp: 9999999999 })}.x`;
  store.dispatch(sessionEstablished({ accessToken: token, refreshToken: 'r' }));
}

const visit = (path: string) =>
  render(
    <Provider store={store}>
      <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<div>LOGIN PAGE</div>} />
          <Route path="/vendor" element={<div>VENDOR HOME</div>} />
          <Route path="/app" element={<div>CUSTOMER HOME</div>} />
          <Route
            path="/vendor/reports"
            element={
              <ProtectedRoute allowedRoles={['SHOP_OWNER', 'SHOP_MANAGER']}>
                <div>REPORTS PAGE</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
      </QueryClientProvider>
    </Provider>
  );

beforeEach(() => {
  localStorage.clear();
  store.dispatch(loggedOut());
});

describe('owner-only pages', () => {
  it.each(['SHOP_OWNER', 'SHOP_MANAGER'] as const)('are open to a %s', (role) => {
    signInAs(role);
    visit('/vendor/reports');
    expect(screen.getByText('REPORTS PAGE')).toBeTruthy();
  });

  it('send shop staff back to their own home instead of a page that can only say "forbidden"', () => {
    signInAs('SHOP_STAFF');
    visit('/vendor/reports');
    expect(screen.queryByText('REPORTS PAGE')).toBeNull();
    expect(screen.getByText('VENDOR HOME')).toBeTruthy();
  });

  it('send a customer to the customer app, and a signed-out visitor to sign in', () => {
    signInAs('CUSTOMER');
    visit('/vendor/reports');
    expect(screen.getByText('CUSTOMER HOME')).toBeTruthy();

    store.dispatch(loggedOut());
    visit('/vendor/reports');
    expect(screen.getByText('LOGIN PAGE')).toBeTruthy();
  });
});
