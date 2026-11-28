import { apiClient } from '../../services/apiClient';

export interface CustomerProfile {
  name: string;
  mobile: string;
  email: string | null;
  shop: { name: string; address: string | null; phone: string | null };
}

/** A discount the shop has given this customer (no staff note). product null = on everything. */
export interface MyDiscount {
  id: number;
  product: { id: number; name: string | null; unit: string | null } | null;
  discountType: 'PERCENT' | 'FLAT';
  value: string;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}

export const customerApi = {
  me: () => apiClient.get<CustomerProfile>('/customers/me').then((r) => r.data),
  myDiscounts: () => apiClient.get<{ data: MyDiscount[] }>('/customers/me/discounts').then((r) => r.data.data),
};
