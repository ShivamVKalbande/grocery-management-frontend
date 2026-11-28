import { apiClient } from '../../services/apiClient';
import type { Product } from '../products/types';

export type MasterUnit = 'KG' | 'LITER' | 'PIECE' | 'GRAM' | 'ML';
export type MasterStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** A master list item: product details only (never prices or stock). */
export interface MasterItem {
  id: number;
  sizeOf: number | null; // another size of this master item
  sizeLabel: string | null;
  name: string;
  nameHi: string | null;
  nameMr: string | null;
  brand: string | null;
  categoryName: string | null;
  unit: MasterUnit;
  keywords: string | null;
  description: string | null;
  status: MasterStatus;
  rejectReason: string | null;
  // Shop view
  mine?: boolean; // suggested by this shop
  myProductId?: number | null; // this shop already sells it
  // Admin view
  createdByShop?: { id: number; name: string | null } | null;
  usedByShops?: number;
  createdAt?: string;
  similar?: MasterItem[]; // approved items with the same name (for merging a duplicate)
}

export interface MasterItemInput {
  name: string;
  nameHi?: string | null;
  nameMr?: string | null;
  brand?: string | null;
  categoryName?: string | null;
  unit: MasterUnit;
  sizeLabel?: string | null;
  sizeOf?: number | null;
  keywords?: string | null;
  description?: string | null;
}

export interface MasterPage {
  data: MasterItem[];
  categories?: string[];
  waitingForApproval?: number;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AddFromMasterItem {
  masterProductId: number;
  productCode?: string;
  categoryId?: number | null;
  mrp?: string | null;
  purchasePrice?: string; // left out by staff who may not see costs
  sellingPrice: string;
  openingStock: string;
  minStockThreshold: string;
}

export interface MasterImportResult {
  applied: boolean;
  error?: string;
  rows: { line: number; name: string; size: string; action: 'CREATE' | 'SKIP' | 'ERROR'; errors: string[]; note?: string }[];
  summary: { create: number; skip: number; errors: number };
}

type ListParams = { q?: string; category?: string; status?: MasterStatus; page?: number; limit?: number };

export const masterApi = {
  // Shop team
  list: (params: ListParams = {}) => apiClient.get<MasterPage>('/master-products', { params }).then((r) => r.data),
  suggest: (input: MasterItemInput) => apiClient.post<MasterItem>('/master-products', input).then((r) => r.data),
  updateOwn: (id: number, input: Partial<MasterItemInput>) => apiClient.put<MasterItem>(`/master-products/${id}`, input).then((r) => r.data),
  addToShop: (items: AddFromMasterItem[]) => apiClient.post<{ data: Product[] }>('/products/from-master', { items }).then((r) => r.data),

  // Platform admin
  adminList: (params: ListParams = {}) => apiClient.get<MasterPage>('/master-products/admin', { params }).then((r) => r.data),
  adminCreate: (input: MasterItemInput) => apiClient.post<MasterItem>('/master-products/admin', input).then((r) => r.data),
  adminUpdate: (id: number, input: Partial<MasterItemInput>) => apiClient.put<MasterItem>(`/master-products/admin/${id}`, input).then((r) => r.data),
  approve: (id: number) => apiClient.post<MasterItem>(`/master-products/admin/${id}/approve`).then((r) => r.data),
  reject: (id: number, reason: string) => apiClient.post<MasterItem>(`/master-products/admin/${id}/reject`, { reason }).then((r) => r.data),
  merge: (id: number, intoId: number) => apiClient.post<MasterItem>(`/master-products/admin/${id}/merge`, { intoId }).then((r) => r.data),
  remove: (id: number) => apiClient.delete(`/master-products/admin/${id}`),
  importCsv: (csv: string, apply: boolean) => apiClient.post<MasterImportResult>('/master-products/admin/import', { csv, apply }).then((r) => r.data),
  templateCsv: () => apiClient.get<string>('/master-products/admin/template', { responseType: 'text' }).then((r) => r.data),
};
