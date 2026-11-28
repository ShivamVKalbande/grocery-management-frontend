import { beforeEach, describe, expect, it } from 'vitest';
import { store } from '../../app/store';
import { tokenStorage } from '../../services/tokenStorage';
import { loggedOut, sessionEstablished, userRefreshed } from './authSlice';

function token(role: string, exp = 9999999999) {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  return `${b64({ alg: 'none' })}.${b64({ userId: 5, role, shopId: 1, iat: 0, exp })}.x`;
}

beforeEach(() => {
  localStorage.clear();
  store.dispatch(loggedOut());
});

describe('keeping the signed-in role current', () => {
  it('picks up a changed role after a silent token refresh, without signing out', () => {
    store.dispatch(sessionEstablished({ accessToken: token('SHOP_MANAGER'), refreshToken: 'r' }));
    expect(store.getState().auth.user?.role).toBe('SHOP_MANAGER');

    tokenStorage.setAccessToken(token('SHOP_STAFF')); // what the refresh call does
    store.dispatch(userRefreshed());
    expect(store.getState().auth.user?.role).toBe('SHOP_STAFF');
  });

  it('ignores an expired or missing token rather than blanking the user', () => {
    store.dispatch(sessionEstablished({ accessToken: token('SHOP_MANAGER'), refreshToken: 'r' }));
    tokenStorage.setAccessToken(token('SHOP_STAFF', 1)); // long expired
    store.dispatch(userRefreshed());
    expect(store.getState().auth.user?.role).toBe('SHOP_MANAGER');
  });
});
