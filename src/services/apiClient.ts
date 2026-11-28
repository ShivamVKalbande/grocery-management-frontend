import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthTokens } from '../types/auth';
import { tokenStorage } from './tokenStorage';

const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';

export const apiClient = axios.create({ baseURL });

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Paths that must never trigger a refresh-and-retry themselves, or a failing
// login/refresh call would recurse into another refresh attempt.
const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh'];

let refreshPromise: Promise<string> | null = null;

/** Ensures concurrent 401s only trigger one /auth/refresh call, not one per failed request. */
function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = tokenStorage.getRefreshToken();
      if (!refreshToken) throw new Error('No refresh token available');
      const res = await axios.post<Pick<AuthTokens, 'accessToken'>>(`${baseURL}/auth/refresh`, { refreshToken });
      tokenStorage.setAccessToken(res.data.accessToken);
      // The new token may carry a different role (e.g. after being promoted or demoted); let the app re-read it.
      window.dispatchEvent(new CustomEvent('auth:token-refreshed'));
      return res.data.accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/** Fires when a refresh attempt itself fails — nothing short of a fresh login can recover. App.tsx listens for this. */
export function emitSessionExpired(message?: string): void {
  window.dispatchEvent(new CustomEvent('auth:session-expired', { detail: { message } }));
}

// When the server says *why* a session can't continue (the shop was switched off, access removed), show that
// instead of the generic "session expired".
const EXPLAINED_CODES = ['SHOP_INACTIVE', 'ACCOUNT_DISABLED'];
function explainedReason(err: unknown): string | undefined {
  if (!axios.isAxiosError(err)) return undefined;
  const body = err.response?.data as { error?: { code?: string; message?: string } } | undefined;
  return body?.error?.code && EXPLAINED_CODES.includes(body.error.code) ? body.error.message : undefined;
}

apiClient.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const isAuthPath = original?.url && AUTH_PATHS.some((p) => original.url!.includes(p));

    if (error.response?.status === 401 && original && !original._retried && !isAuthPath) {
      original._retried = true;
      try {
        const newAccessToken = await refreshAccessToken();
        original.headers = original.headers ?? {};
        original.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(original);
      } catch (refreshError) {
        tokenStorage.clear();
        emitSessionExpired(explainedReason(refreshError) ?? explainedReason(error));
      }
    }

    return Promise.reject(error);
  }
);

/** Extracts the backend's {error: {code, message}} shape, falling back for network errors etc. */
export function apiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const body = err.response?.data as { error?: { message?: string } } | undefined;
    if (body?.error?.message) return body.error.message;
    if (err.message) return err.message;
  }
  return 'Something went wrong. Please try again.';
}

/** The backend's machine-readable error code (e.g. OVER_WEIGH_LIMIT), if there is one. */
export function apiErrorCode(err: unknown): string | undefined {
  if (!axios.isAxiosError(err)) return undefined;
  return (err.response?.data as { error?: { code?: string } } | undefined)?.error?.code;
}
