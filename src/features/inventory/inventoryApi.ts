import { apiClient } from '../../services/apiClient';
import type { PaginatedResponse } from '../../types/api';
import type { AdjustStockInput, InventoryStatus, LowStockItem, StockCountResult, StockTransaction, MissingCost } from './types';

export const inventoryApi = {
  getForProduct: (productId: number) => apiClient.get<InventoryStatus>(`/inventory/${productId}`).then((r) => r.data),

  listLowStock: () => apiClient.get<{ data: LowStockItem[] }>('/inventory/low-stock').then((r) => r.data.data),

  adjust: (productId: number, input: AdjustStockInput) =>
    apiClient.post<InventoryStatus>(`/inventory/${productId}/adjust`, input).then((r) => r.data),

  listTransactions: (productId: number, page = 1, limit = 20) =>
    apiClient.get<PaginatedResponse<StockTransaction>>(`/inventory/${productId}/transactions`, { params: { page, limit } }).then((r) => r.data),

  /** Stock adjustment: set each product to what is really on the shelf. Products already right are skipped. */
  count: (items: { productId: number; countedStock: string }[], reason?: string) =>
    apiClient.post<StockCountResult>('/inventory/count', { items, reason }).then((r) => r.data),

  /** Deliveries recorded without a purchase price (owner/manager, or staff if allowed). */
  listMissingCosts: () => apiClient.get<{ data: MissingCost[] }>('/inventory/missing-costs').then((r) => r.data.data),
  missingCostCount: () => apiClient.get<{ count: number }>('/inventory/missing-costs/count').then((r) => r.data.count),
  fillCost: (batchId: number, purchasePrice: string) =>
    apiClient.put<{ salesUpdated: number; stillToFill: number }>(`/inventory/batches/${batchId}/cost`, { purchasePrice }).then((r) => r.data),
};
