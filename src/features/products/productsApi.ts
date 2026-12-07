import { apiClient } from '../../services/apiClient';
import type { PaginatedResponse } from '../../types/api';
import type { ImportResult } from './importTypes';
import type { CreateDiscountInput, CreateProductInput, PriceTier, Product, ProductListFilters, UpdateProductInput } from './types';

/** A product of the shop's own without a Hindi/Marathi name in the shop's languages (GET /products/missing-names). */
export interface MissingName {
  id: number;
  name: string;
  nameHi: string | null;
  nameMr: string | null;
  category: string | null;
}

export const productsApi = {
  missingNames: () =>
    apiClient.get<{ languages: ('hi' | 'mr')[]; total: number; data: MissingName[] }>('/products/missing-names').then((r) => r.data),
  list: (filters: ProductListFilters = {}) =>
    apiClient
      .get<PaginatedResponse<Product>>('/products', {
        params: { ...filters, lowStock: filters.lowStock ? 'true' : undefined },
      })
      .then((r) => r.data),

  getOne: (id: number) => apiClient.get<Product>(`/products/${id}`).then((r) => r.data),

  create: (input: CreateProductInput) => apiClient.post<Product>('/products', input).then((r) => r.data),

  update: (id: number, input: UpdateProductInput) => apiClient.put<Product>(`/products/${id}`, input).then((r) => r.data),

  remove: (id: number) => apiClient.delete(`/products/${id}`),

  addDiscount: (productId: number, input: CreateDiscountInput) =>
    apiClient.post(`/products/${productId}/discounts`, input).then((r) => r.data),

  removeDiscount: (productId: number, discountId: number) => apiClient.delete(`/products/${productId}/discounts/${discountId}`),

  // Bulk CSV. Import is checked first (apply: false) and only saved with apply: true when every row is fine.
  importCsv: (csv: string, apply: boolean) => apiClient.post<ImportResult>('/products/import', { csv, apply }).then((r) => r.data),
  exportCsv: (template = false) =>
    apiClient.get<Blob>('/products/export', { params: template ? { template: 1 } : {}, responseType: 'blob' }).then((r) => r.data),

  // Replaces the whole set of quantity price slabs ([] removes them).
  /** A new price waiting for the old stock to sell out: start it now, or drop it and keep today's price. */
  startWaitingPrice: (id: number) => apiClient.post<Product>(`/products/${id}/waiting-price/start`).then((r) => r.data),
  cancelWaitingPrice: (id: number) => apiClient.delete<Product>(`/products/${id}/waiting-price`).then((r) => r.data),
  setPriceTiers: (productId: number, tiers: PriceTier[]) => apiClient.put<Product>(`/products/${productId}/price-tiers`, { tiers }).then((r) => r.data),
};
