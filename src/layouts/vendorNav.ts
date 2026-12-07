import type { UserRole } from '../types/auth';

export interface VendorNavItem {
  label: string;
  to: string;
  end?: boolean;
  roles: UserRole[];
  costsOnly?: boolean; // shown only to people who may see purchase prices
  group?: NavGroup; // menu heading it sits under (Dashboard and Notifications have none)
}

export type NavGroup = 'Sell' | 'Stock' | 'Money' | 'Shop';

const ALL: UserRole[] = ['SHOP_OWNER', 'SHOP_MANAGER', 'SHOP_STAFF'];
const MANAGE: UserRole[] = ['SHOP_OWNER', 'SHOP_MANAGER'];
const OWNER: UserRole[] = ['SHOP_OWNER'];

// Mirrors which roles the backend lets through for each area, so nobody is shown a page that will only say "forbidden".
// Grouped so the menu stays easy to scan as it grows: what you sell, your stock, your money, your shop.
export const VENDOR_NAV: VendorNavItem[] = [
  { label: 'Dashboard', to: '/vendor', end: true, roles: MANAGE },
  { label: 'Notifications', to: '/vendor/notifications', roles: ALL },
  { label: 'New sale', to: '/vendor/sale', roles: ALL, group: 'Sell' },
  { label: 'Orders', to: '/vendor/orders', roles: ALL, group: 'Sell' },
  { label: 'Customers', to: '/vendor/customers', roles: MANAGE, group: 'Sell' },
  { label: 'Products', to: '/vendor/products', roles: ALL, group: 'Stock' },
  { label: 'Inventory', to: '/vendor/inventory', roles: ALL, group: 'Stock' },
  { label: 'Stock adjustment', to: '/vendor/stock-adjustment', roles: ALL, group: 'Stock' },
  { label: 'Costs to fill in', to: '/vendor/costs', roles: ALL, costsOnly: true, group: 'Stock' },
  { label: 'Names to fill in', to: '/vendor/names', roles: MANAGE, group: 'Stock' },
  { label: 'Reports', to: '/vendor/reports', roles: MANAGE, group: 'Money' },
  { label: 'Expenses', to: '/vendor/expenses', roles: MANAGE, group: 'Money' },
  { label: 'Salaries', to: '/vendor/salaries', roles: OWNER, group: 'Money' },
  { label: 'Team', to: '/vendor/team', roles: OWNER, group: 'Shop' },
  { label: 'Voice', to: '/vendor/voice', roles: MANAGE, group: 'Shop' },
  { label: 'My shop', to: '/vendor/shop', roles: MANAGE, group: 'Shop' },
];

export const navItemsFor = (role: UserRole, canSeeCosts = role !== 'SHOP_STAFF') =>
  VENDOR_NAV.filter((i) => i.roles.includes(role) && (!i.costsOnly || canSeeCosts));
