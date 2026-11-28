import { jwtDecode } from 'jwt-decode';
import type { AccessTokenPayload, AuthUser } from '../types/auth';

/**
 * Reads role/shopId/customerId out of the access token's payload. This is NOT
 * signature verification — the server already verified it; the frontend only
 * needs to read the already-trusted claims to decide which layout/routes to show.
 */
export function decodeAccessToken(token: string): AuthUser {
  const payload = jwtDecode<AccessTokenPayload>(token);
  return { userId: payload.userId, role: payload.role, shopId: payload.shopId, customerId: payload.customerId };
}

export function isTokenExpired(token: string): boolean {
  try {
    const { exp } = jwtDecode<AccessTokenPayload>(token);
    return Date.now() >= exp * 1000;
  } catch {
    return true;
  }
}
