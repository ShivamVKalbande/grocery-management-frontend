import { useQuery } from '@tanstack/react-query';
import { shopsApi } from '../features/shops/shopsApi';
import { useAuth } from './useAuth';

/**
 * Whether to show purchase prices, profit and batch costs to the person signed in.
 * Owner and managers: always. Staff: only if the owner switched on "Let staff see and enter purchase prices".
 * The server enforces this too (staff get no costs and what they send as a cost is ignored); this only keeps
 * the screens from showing empty boxes.
 */
export function useCanSeeCosts(): boolean {
  const { user } = useAuth();
  const isStaff = user?.role === 'SHOP_STAFF';
  const { data: shop } = useQuery({ queryKey: ['shops', 'me'], queryFn: shopsApi.getMine, staleTime: 5 * 60_000, enabled: isStaff });
  if (user?.role === 'SHOP_OWNER' || user?.role === 'SHOP_MANAGER') return true;
  return isStaff && !!shop?.youCanSeeCosts;
}
