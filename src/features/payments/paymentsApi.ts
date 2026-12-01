import { apiClient } from '../../services/apiClient';

export interface GatewayOrder {
  gatewayOrderId: string;
  amount: string;
  currency: string;
  keyId: string;
}

/** The customer's pay screen for one order, built by the server from the shop's UPI ID and the order amount. */
export interface UpiDetails {
  orderNumber: string;
  amount: string;
  upiId: string;
  payeeName: string;
  note: string;
  upiLink: string; // upi://pay?… — opens GPay / PhonePe / Paytm; also the text of the QR code
  customerPaidAt: string | null;
  customerRef: string | null;
}

export interface UpiWaiting {
  orderId: number;
  orderNumber: string;
  orderStatus: string;
  amount: string;
  customer: { name: string | null; mobile: string | null };
  customerPaidAt: string | null;
  customerRef: string | null;
  placedAt: string;
}

export const paymentsApi = {
  // Customer
  upiDetails: (orderId: number) => apiClient.get<UpiDetails>(`/payments/${orderId}/upi`).then((r) => r.data),
  sayPaid: (orderId: number, reference?: string) => apiClient.post<{ status: 'PENDING' }>(`/payments/${orderId}/upi-paid`, { reference: reference || null }).then((r) => r.data),
  // Owner / manager
  confirmUpi: (orderId: number) => apiClient.post<{ status: 'PAID'; invoiceNumber: string }>(`/payments/${orderId}/confirm-upi`).then((r) => r.data),
  upiNotReceived: (orderId: number) => apiClient.post<{ status: 'PENDING' }>(`/payments/${orderId}/upi-not-received`).then((r) => r.data),
  upiWaiting: () => apiClient.get<{ data: UpiWaiting[] }>('/payments/upi-waiting').then((r) => r.data.data),

  markCashPaid: (orderId: number) => apiClient.post<{ status: 'PAID' }>(`/payments/${orderId}/mark-cash-paid`).then((r) => r.data),
  initiateOnline: (orderId: number) => apiClient.post<GatewayOrder>(`/payments/${orderId}/initiate`).then((r) => r.data),
};
