import { apiClient } from '../../services/apiClient';

export interface Invoice {
  invoiceNumber: string;
  amount: string;
  createdAt: string;
  shop: { name: string; address: string | null; phone: string | null } | null;
  order: { id: number; orderNumber: string; createdAt: string };
  customer: { name: string; mobile: string | null } | null;
  items: { productName: string; productNameHi?: string | null; productNameMr?: string | null; unit?: string; quantity: string; unitPrice: string; listPrice?: string | null; mrp?: string | null; discount: string; discountSource?: 'OFFER' | 'CUSTOMER' | null; lineTotal: string; priceSteps?: { quantity: string; unitPrice: string; total: string }[] }[];
  subtotal: string;
  discountTotal: string;
  grandTotal: string;
  mrpSavings?: string;
}

export const invoicesApi = {
  getForOrder: (orderId: number) => apiClient.get<Invoice>(`/invoices/${orderId}`).then((r) => r.data),
};
