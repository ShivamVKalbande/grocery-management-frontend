import { apiClient } from '../../services/apiClient';

export type PayMethod = 'CASH' | 'UPI' | 'BANK';

export interface Expense {
  id: number;
  category: string;
  amount: string;
  paidOn: string;
  method: PayMethod;
  note: string | null;
  billId: number | null;
  billMonth: string | null;
  recordedBy: string | null;
}

export interface MonthlyBill {
  id: number;
  name: string;
  category: string;
  amount: string | null; // null: changes every month (electricity)
  dayOfMonth: number;
  method: PayMethod | null;
  active: boolean;
}

export interface DueBill extends MonthlyBill {
  dueOn: string;
  state: 'LATE' | 'TODAY' | 'UPCOMING';
  lastPaid: string | null;
}

export interface ExpenseMonth {
  month: string;
  total: string;
  lastMonthTotal: string;
  change: string;
  byCategory: { category: string; total: string; count: number; lastMonth: string }[];
  expenses: Expense[];
  due: DueBill[];
}

export interface ExpenseInput {
  category: string;
  amount: string;
  paidOn?: string;
  method: PayMethod;
  note?: string | null;
}

export interface BillInput {
  name: string;
  category: string;
  amount?: string | null;
  dayOfMonth: number;
  method?: PayMethod | null;
}

export const expensesApi = {
  month: (month: string) => apiClient.get<ExpenseMonth>('/expenses', { params: { month } }).then((r) => r.data),
  add: (input: ExpenseInput) => apiClient.post<Expense>('/expenses', input).then((r) => r.data),
  update: (id: number, input: Partial<ExpenseInput>) => apiClient.patch<Expense>(`/expenses/${id}`, input).then((r) => r.data),
  remove: (id: number) => apiClient.delete(`/expenses/${id}`).then(() => undefined),
  bills: () => apiClient.get<{ data: MonthlyBill[] }>('/expenses/bills').then((r) => r.data.data),
  addBill: (input: BillInput) => apiClient.post<MonthlyBill>('/expenses/bills', input).then((r) => r.data),
  updateBill: (id: number, input: Partial<BillInput> & { active?: boolean }) => apiClient.patch<MonthlyBill>(`/expenses/bills/${id}`, input).then((r) => r.data),
  payBill: (id: number, input: { month: string; amount: string; paidOn?: string; method: PayMethod; note?: string | null }) =>
    apiClient.post<Expense>(`/expenses/bills/${id}/pay`, input).then((r) => r.data),
};

export const METHOD_LABEL: Record<PayMethod, string> = { CASH: 'Cash', UPI: 'UPI', BANK: 'Bank' };
