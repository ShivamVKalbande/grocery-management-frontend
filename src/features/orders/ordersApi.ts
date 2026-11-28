import { apiClient } from '../../services/apiClient';
import type { PaginatedResponse } from '../../types/api';
import type { OrderDetail, OrderStatus, OrderSummary, Quote, WorkloadRow } from './types';

export const ordersApi = {
  list: (filters: { page?: number; limit?: number; status?: OrderStatus; assigned?: 'me' | 'none' | number } = {}) =>
    apiClient.get<PaginatedResponse<OrderSummary>>('/orders', { params: filters }).then((r) => r.data),

  checkout: (input: { items: { productId: number; quantity: string }[]; paymentMethod: 'CASH' | 'ONLINE' }) =>
    apiClient.post<OrderDetail>('/orders', input).then((r) => r.data),

  // Staff entering an order for a customer. Only ids and quantities are sent; the server prices everything.
  createCounterSale: (input: { customerId?: number; items: { productId: number; quantity: string }[]; paidNow: boolean }) =>
    apiClient.post<OrderDetail>('/orders/counter', input).then((r) => r.data),

  // Prices a cart exactly as placing it would (slabs, offers, the customer's own discounts). Writes nothing.
  // customerId is only used for shop staff billing someone; a customer is always priced as themselves.
  quote: (input: { customerId?: number; items: { productId: number; quantity: string }[] }) =>
    apiClient.post<Quote>('/orders/quote', input).then((r) => r.data),

  getOne: (id: number) => apiClient.get<OrderDetail>(`/orders/${id}`).then((r) => r.data),

  updateStatus: (id: number, status: OrderStatus, note?: string) =>
    apiClient.patch<OrderDetail>(`/orders/${id}/status`, { status, note }).then((r) => r.data),

  /** Open orders per team member, least busy first. */
  workload: () => apiClient.get<{ data: WorkloadRow[] }>('/orders/workload').then((r) => r.data.data),

  /** Give an order to a team member, or null to leave it unassigned. Staff may only take unassigned orders for themselves. */
  assign: (id: number, userId: number | null) =>
    apiClient.patch<OrderDetail>(`/orders/${id}/assign`, { userId }).then((r) => r.data),
};
