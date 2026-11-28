import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { tokenStorage } from '../../services/tokenStorage';
import type { AuthTokens, AuthUser } from '../../types/auth';
import { decodeAccessToken, isTokenExpired } from '../../utils/jwt';

interface AuthState {
  user: AuthUser | null;
}

/** Restores session from localStorage on page load/refresh, so a reload doesn't bounce the user to /login. */
function loadInitialUser(): AuthUser | null {
  const token = tokenStorage.getAccessToken();
  if (!token || isTokenExpired(token)) return null;
  try {
    return decodeAccessToken(token);
  } catch {
    return null;
  }
}

const initialState: AuthState = {
  user: loadInitialUser(),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionEstablished(state, action: PayloadAction<AuthTokens>) {
      tokenStorage.setTokens(action.payload);
      state.user = decodeAccessToken(action.payload.accessToken);
    },
    /** Re-read the user from the stored token after a silent refresh, so a changed role shows up without signing out. */
    userRefreshed(state) {
      const token = tokenStorage.getAccessToken();
      if (!token || isTokenExpired(token)) return;
      try {
        state.user = decodeAccessToken(token);
      } catch {
        /* keep the current user */
      }
    },
    loggedOut(state) {
      tokenStorage.clear();
      state.user = null;
    },
  },
});

export const { sessionEstablished, userRefreshed, loggedOut } = authSlice.actions;
export default authSlice.reducer;
