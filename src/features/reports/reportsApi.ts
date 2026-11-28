import { apiClient } from '../../services/apiClient';
import type { PaginatedResponse } from '../../types/api';

export interface DashboardStats {
  todaysSales: string;
  todaysProfit: string;
  todaysUncostedLines: number;
  todaysOrders: number;
  pendingOrders: number;
  completedOrdersToday: number;
  lowStockProducts: number;
  totalProducts: number;
  totalCustomers: number;
  thisMonth?: { sales: string; profit: string } & AfterCosts;
}

export interface RangeParams {
  dateFrom?: string;
  dateTo?: string;
}

export interface SalesReport {
  groupBy: 'day' | 'month';
  totals: { sales: string; orders: number };
  points: { period: string; orderCount: number; sales: string }[];
}

export interface OrdersReport {
  total: number;
  completed: number;
  cancelled: number;
  pending: number;
  byStatus: { status: string; count: number }[];
}

export interface PaymentsReport {
  summary: { cashSales: string; onlineSales: string; pendingAmount: string; pendingCount: number; successfulCount: number };
  breakdown: { method: 'CASH' | 'ONLINE'; status: 'PENDING' | 'PAID' | 'FAILED'; count: number; total: string }[];
}

export interface StockMovement {
  id: number;
  productName: string;
  type: string;
  quantity: string;
  balanceAfter: string;
  reason: string | null;
  createdAt: string;
}

export interface ProfitLine {
  sales: string;
  cost: string;
  profit: string;
  uncostedLines: number;
}

/** Profit on goods, then what's left after running costs. Salaries are the owner's only: null for a manager. */
export interface AfterCosts {
  expenses: string;
  salariesPaid: string | null;
  profitAfterExpenses: string;
  netProfit: string | null;
}

export interface ProfitReport {
  groupBy: 'day' | 'month';
  totals: {
    sales: string;
    costedSales: string;
    cost: string;
    profit: string;
    marginPercent: string | null;
    orders: number;
    uncostedLines: number;
  } & AfterCosts;
  points: (ProfitLine & { period: string; orderCount: number })[];
  topProducts: (ProfitLine & { productName: string; quantity: string })[];
}

export const reportsApi = {
  profit: (params: RangeParams & { groupBy: 'day' | 'month' }) => apiClient.get<ProfitReport>('/reports/profit', { params }).then((r) => r.data),
  dashboard: () => apiClient.get<DashboardStats>('/reports/dashboard').then((r) => r.data),
  sales: (params: RangeParams & { groupBy: 'day' | 'month' }) => apiClient.get<SalesReport>('/reports/sales', { params }).then((r) => r.data),
  orders: (params: RangeParams) => apiClient.get<OrdersReport>('/reports/orders', { params }).then((r) => r.data),
  payments: (params: RangeParams) => apiClient.get<PaymentsReport>('/reports/payments', { params }).then((r) => r.data),
  stockMovements: (page = 1, limit = 15) =>
    apiClient.get<PaginatedResponse<StockMovement>>('/reports/inventory/transactions', { params: { page, limit } }).then((r) => r.data),
};
