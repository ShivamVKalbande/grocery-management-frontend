import { apiClient } from '../../services/apiClient';
import type { PaginatedResponse } from '../../types/api';
import type { IssuedTempPassword } from '../../components/TempPasswordCard';

export interface CustomerRow {
  id: number;
  name: string;
  mobile: string;
  email: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  joinedAt: string;
  orderCount: number;
  totalSpent: string;
  lastOrderAt: string | null;
  hasAccount: boolean;
  loginStatus?: 'NONE' | 'WAITING' | 'ACTIVE'; // WAITING: has a temporary password, hasn't signed in yet
  activeDiscounts: number;
}

/** A discount given to one customer. product null = on every product (always a percentage). */
export interface CustomerDiscount {
  id: number;
  product: { id: number; name: string | null; unit: string | null } | null;
  discountType: 'PERCENT' | 'FLAT';
  value: string;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  note: string | null;
  createdAt: string;
}

export interface NewCustomerDiscount {
  productId?: number;
  discountType: 'PERCENT' | 'FLAT';
  value: string;
  startsAt?: string;
  endsAt?: string;
  note?: string;
}

export interface CustomerChoice {
  id: number;
  name: string | null;
  mobile: string | null;
  hasAccount: boolean;
}

/** A newly added customer: with a mobile number they also get a sign-in and a temporary password (shown once). */
export type AddedCustomer = CustomerChoice & Partial<IssuedTempPassword> & { loginNote?: string };

export const customersListApi = {
  /** Add a customer. With a mobile number they get a sign-in with a temporary password. */
  create: (input: { name: string; mobile?: string }) => apiClient.post<AddedCustomer>('/customers', input).then((r) => r.data),
  /** A new temporary password (first sign-in or forgotten password). Owner and manager. */
  newTempPassword: (customerId: number) => apiClient.post<IssuedTempPassword>(`/customers/${customerId}/temp-password`).then((r) => r.data),

  /** A few matches by name or number, for choosing who a sale is for. */
  lookup: (q: string) => apiClient.get<{ data: CustomerChoice[] }>('/customers/lookup', { params: { q } }).then((r) => r.data.data),

  discounts: (customerId: number) => apiClient.get<{ data: CustomerDiscount[] }>(`/customers/${customerId}/discounts`).then((r) => r.data.data),
  addDiscount: (customerId: number, input: NewCustomerDiscount) => apiClient.post<CustomerDiscount>(`/customers/${customerId}/discounts`, input).then((r) => r.data),
  removeDiscount: (customerId: number, discountId: number) => apiClient.delete(`/customers/${customerId}/discounts/${discountId}`).then(() => undefined),

  list: (params: { q?: string; page?: number; limit?: number } = {}) =>
    apiClient.get<PaginatedResponse<CustomerRow>>('/customers', { params }).then((r) => r.data),
};
