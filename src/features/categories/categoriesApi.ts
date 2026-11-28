import { apiClient } from '../../services/apiClient';
import type { Category } from './types';

export const categoriesApi = {
  list: () => apiClient.get<{ data: Category[] }>('/categories').then((r) => r.data.data),
  create: (name: string) => apiClient.post<{ id: number; name: string }>('/categories', { name }).then((r) => r.data),
  rename: (id: number, name: string) => apiClient.put<{ id: number; name: string }>(`/categories/${id}`, { name }).then((r) => r.data),
  remove: (id: number) => apiClient.delete(`/categories/${id}`),
};
