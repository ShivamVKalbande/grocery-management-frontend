import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import cartReducer, { cartStorageKey } from '../features/cart/cartSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
  },
});

// Persist the cart under the signed-in user's id whenever it changes.
store.subscribe(() => {
  const { cart } = store.getState();
  if (cart.userId !== null) {
    localStorage.setItem(cartStorageKey(cart.userId), JSON.stringify(cart.lines));
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
