import { apiClient } from '../../services/apiClient';

export interface GatewayOrder {
  gatewayOrderId: string;
  amount: string;
  currency: string;
  keyId: string;
}

export const paymentsApi = {
  markCashPaid: (orderId: number) => apiClient.post<{ status: 'PAID' }>(`/payments/${orderId}/mark-cash-paid`).then((r) => r.data),
  initiateOnline: (orderId: number) => apiClient.post<GatewayOrder>(`/payments/${orderId}/initiate`).then((r) => r.data),
};
