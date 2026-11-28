import { beforeEach, describe, expect, it } from 'vitest';
import { store } from '../../app/store';
import { loggedOut, sessionEstablished } from '../auth/authSlice';
import { addToCart, clearCart } from './cartSlice';

// jwt-decode only reads the payload; it never verifies, so an unsigned token is fine here.
function fakeToken(userId: number): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'none' })}.${b64({ userId, role: 'CUSTOMER', shopId: 1, customerId: userId, iat: 0, exp: 9999999999 })}.x`;
}
const signIn = (userId: number) => store.dispatch(sessionEstablished({ accessToken: fakeToken(userId), refreshToken: 'r' }));
const sugar = { productId: 2, name: 'Sugar', unit: 'KG', quantity: '1' };
const rice = { productId: 3, name: 'Rice', unit: 'KG', quantity: '2' };

describe('cart is private to each signed-in user on a shared device', () => {
  beforeEach(() => {
    localStorage.clear();
    store.dispatch(loggedOut());
  });

  it("never shows one user's cart to another, and restores it when they come back", () => {
    signIn(1);
    store.dispatch(addToCart(sugar));
    expect(store.getState().cart.lines).toEqual([sugar]);

    store.dispatch(loggedOut());
    expect(store.getState().cart.lines).toEqual([]);

    signIn(2);
    expect(store.getState().cart.lines).toEqual([]); // user 2 must not see user 1's items
    store.dispatch(addToCart(rice));

    store.dispatch(loggedOut());
    signIn(1);
    expect(store.getState().cart.lines).toEqual([sugar]); // user 1's cart came back, without user 2's rice
  });

  it('persists to localStorage under the user id, and clearing the cart persists too', () => {
    signIn(7);
    store.dispatch(addToCart(sugar));
    expect(JSON.parse(localStorage.getItem('grocery_cart_7')!)).toEqual([sugar]);
    store.dispatch(clearCart());
    expect(JSON.parse(localStorage.getItem('grocery_cart_7')!)).toEqual([]);
  });

  it('does not write anything while signed out', () => {
    store.dispatch(loggedOut());
    store.dispatch(addToCart(sugar)); // e.g. a stray dispatch
    expect(Object.keys(localStorage).filter((k) => k.startsWith('grocery_cart_'))).toEqual([]);
  });
});
