import type { UserRole } from '../types/auth';
import { VENDOR_ROLES } from '../types/auth';

export function homePathForRole(role: UserRole): string {
  if (role === 'PLATFORM_ADMIN') return '/admin';
  if (VENDOR_ROLES.includes(role)) return '/vendor';
  return '/app'; // CUSTOMER
}
