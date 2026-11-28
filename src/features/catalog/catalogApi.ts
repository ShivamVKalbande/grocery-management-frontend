import { apiClient } from '../../services/apiClient';
import type { PaginatedResponse } from '../../types/api';
import type { CatalogProduct } from './types';

export const catalogApi = {
  list: (params: { q?: string; categoryId?: number; page?: number; limit?: number; sort?: 'name' | 'offers' } = {}) =>
    apiClient.get<PaginatedResponse<CatalogProduct>>('/products', { params }).then((r) => r.data),
  getOne: (id: number) => apiClient.get<CatalogProduct>(`/products/${id}`).then((r) => r.data),
  voiceSearch: (text: string) =>
    apiClient.post<{ query: string } & PaginatedResponse<CatalogProduct>>('/voice/search', { text }).then((r) => r.data),
};
