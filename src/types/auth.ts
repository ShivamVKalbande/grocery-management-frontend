// Mirrors backend src/utils/jwt.ts's AccessTokenPayload. The frontend decodes (never
// verifies — the server already did) the JWT payload to read these, since none of
// this is returned as a separate field in the login/register response body.
export type UserRole = 'PLATFORM_ADMIN' | 'SHOP_OWNER' | 'SHOP_MANAGER' | 'SHOP_STAFF' | 'CUSTOMER';

export interface AccessTokenPayload {
  userId: number;
  role: UserRole;
  shopId: number | null;
  customerId?: number;
  exp: number;
  iat: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthUser {
  userId: number;
  role: UserRole;
  shopId: number | null;
  customerId?: number;
}

export const VENDOR_ROLES: UserRole[] = ['SHOP_OWNER', 'SHOP_MANAGER', 'SHOP_STAFF'];
