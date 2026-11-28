import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { sessionEstablished, loggedOut } from '../auth/authSlice';
import { tokenStorage } from '../../services/tokenStorage';
import { decodeAccessToken, isTokenExpired } from '../../utils/jwt';

// Only identity + quantity live in the cart. Prices are always re-fetched live for display and
// recomputed by the server at checkout, so a stale cart can never carry a stale price.
export interface CartLine {
  productId: number;
  name: string;
  unit: string;
  quantity: string;
}

interface CartState {
  userId: number | null;
  lines: CartLine[];
}

const keyFor = (userId: number) => `grocery_cart_${userId}`;

function loadFor(userId: number | null): CartLine[] {
  if (userId === null) return [];
  try {
    return JSON.parse(localStorage.getItem(keyFor(userId)) ?? '[]') as CartLine[];
  } catch {
    return [];
  }
}

function initialState(): CartState {
  const token = tokenStorage.getAccessToken();
  if (!token || isTokenExpired(token)) return { userId: null, lines: [] };
  try {
    const { userId } = decodeAccessToken(token);
    return { userId, lines: loadFor(userId) };
  } catch {
    return { userId: null, lines: [] };
  }
}

const cartSlice = createSlice({
  name: 'cart',
  initialState: initialState(),
  reducers: {
    addToCart(state, action: PayloadAction<CartLine>) {
      const existing = state.lines.find((l) => l.productId === action.payload.productId);
      if (existing) existing.quantity = action.payload.quantity;
      else state.lines.push(action.payload);
    },
    setQuantity(state, action: PayloadAction<{ productId: number; quantity: string }>) {
      const line = state.lines.find((l) => l.productId === action.payload.productId);
      if (line) line.quantity = action.payload.quantity;
    },
    removeFromCart(state, action: PayloadAction<number>) {
      state.lines = state.lines.filter((l) => l.productId !== action.payload);
    },
    clearCart(state) {
      state.lines = [];
    },
  },
  extraReducers: (builder) => {
    // Carts are per-user on this device: signing in loads *that* user's cart, signing out hides it
    // (it stays saved under their id), so a shared phone never shows one person's cart to another.
    builder.addCase(sessionEstablished, (state, action) => {
      const { userId } = decodeAccessToken(action.payload.accessToken);
      state.userId = userId;
      state.lines = loadFor(userId);
    });
    builder.addCase(loggedOut, (state) => {
      state.userId = null;
      state.lines = [];
    });
  },
});

export const { addToCart, setQuantity, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
export { keyFor as cartStorageKey };
