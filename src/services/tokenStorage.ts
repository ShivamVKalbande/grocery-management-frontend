import type { AuthTokens } from '../types/auth';

const ACCESS_KEY = 'grocery_access_token';
const REFRESH_KEY = 'grocery_refresh_token';

export const tokenStorage = {
  getAccessToken: (): string | null => localStorage.getItem(ACCESS_KEY),
  getRefreshToken: (): string | null => localStorage.getItem(REFRESH_KEY),
  setTokens: ({ accessToken, refreshToken }: AuthTokens): void => {
    localStorage.setItem(ACCESS_KEY, accessToken);
    localStorage.setItem(REFRESH_KEY, refreshToken);
  },
  setAccessToken: (accessToken: string): void => {
    localStorage.setItem(ACCESS_KEY, accessToken);
  },
  clear: (): void => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};
