import type { NameLang, SecondLang } from '../names/names';
import { apiClient } from '../../services/apiClient';
import type { IssuedTempPassword } from '../../components/TempPasswordCard';

export interface PublicShop {
  name: string;
  shopCode: string;
  address: string | null;
  phone: string | null;
}

/** The signed-in person's own shop. */
export interface MyShop extends PublicShop {
  id: number;
  status: 'ACTIVE' | 'INACTIVE';
  autoAssignOrders?: boolean; // give each new customer order to the least busy staff member
  staffCanSeeCosts?: boolean; // owner's setting: let staff see and enter purchase prices
  youCanSeeCosts?: boolean; // for the person signed in (owner/manager always)
  onlinePayment?: 'UPI' | 'GATEWAY' | null; // how (and whether) the shop takes online payment
  upiId?: string | null; // owner and managers only
  upiPayeeName?: string | null; // owner and managers only
  nameLanguage?: NameLang; // the shop's default for product names
  secondNameLanguage?: SecondLang;
  names?: { main: NameLang; second: SecondLang; ownChoice: boolean }; // for the person signed in
}

/** How the shop handles orders; owner only. */
export interface OrderHandlingInput {
  autoAssignOrders?: boolean;
  staffCanSeeCosts?: boolean;
  upiId?: string | null; // '' or null turns UPI off
  upiPayeeName?: string | null;
  nameLanguage?: NameLang;
  secondNameLanguage?: SecondLang;
}

/** What the platform admin sees for each shop. */
export interface AdminShop extends PublicShop {
  id: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  owner: { userId: number; name: string | null; mobile: string } | null;
  customerCount: number;
  teamCount: number;
  productCount: number;
  orderCount: number;
  salesTotal: string;
  lastOrderAt: string | null;
}

export interface PlatformStats {
  totalShops: number;
  activeShops: number;
  registeredCustomers: number;
  totalOrders: number;
  totalSales: string;
  todaysOrders: number;
  todaysSales: string;
}

export interface CreateShopInput {
  shopName: string;
  shopCode: string;
  address?: string;
  phone?: string;
  ownerName: string;
  ownerMobile: string;
}

export interface ShopDetailsInput {
  name?: string;
  address?: string | null;
  phone?: string | null;
}

export const shopsApi = {
  /** Your own languages for product names, or { followShop: true } to use the shop's. Anyone, customers too. */
  setMyNames: (choice: { main: NameLang; second: SecondLang } | { followShop: true }) =>
    apiClient.put<{ main: NameLang; second: SecondLang; ownChoice: boolean }>('/shops/me/names', choice).then((r) => r.data),

  // Public, pre-login — feeds the registration picker and the shop's own registration link / QR code.
  listPublic: () => apiClient.get<{ data: PublicShop[] }>('/shops/public').then((r) => r.data.data),
  getPublic: (shopCode: string) => apiClient.get<PublicShop>(`/shops/public/${encodeURIComponent(shopCode)}`).then((r) => r.data),

  // Shop owner (anyone in the shop can read it).
  getMine: () => apiClient.get<MyShop>('/shops/me').then((r) => r.data),
  updateOrderHandling: (input: OrderHandlingInput) => apiClient.patch<MyShop>('/shops/me', input).then((r) => r.data),

  updateMine: (input: ShopDetailsInput) => apiClient.patch<MyShop>('/shops/me', input).then((r) => r.data),

  // Platform admin.
  adminList: (params: { q?: string; status?: 'ACTIVE' | 'INACTIVE' }) =>
    apiClient.get<{ data: AdminShop[] }>('/shops', { params }).then((r) => r.data.data),
  adminGet: (id: number) => apiClient.get<AdminShop>(`/shops/${id}`).then((r) => r.data),
  adminCreate: (input: CreateShopInput) => apiClient.post<{ shopId: number; ownerUserId: number } & IssuedTempPassword>('/shops', input).then((r) => r.data),
  adminUpdate: (id: number, changes: ShopDetailsInput & { status?: 'ACTIVE' | 'INACTIVE' }) =>
    apiClient.patch<AdminShop>(`/shops/${id}`, changes).then((r) => r.data),
  /** The owner forgot their password: a new temporary one (shown once). */
  adminResetOwnerPassword: (id: number) => apiClient.post<IssuedTempPassword>(`/shops/${id}/owner-password`).then((r) => r.data),
  platformStats: () => apiClient.get<PlatformStats>('/shops/stats').then((r) => r.data),
};
