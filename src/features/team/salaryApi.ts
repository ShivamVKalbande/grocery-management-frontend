import { apiClient } from '../../services/apiClient';

export interface StaffProfile {
  joiningDate: string | null; // YYYY-MM-DD
  address: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  idProofType: string | null;
  idProofNumber: string | null;
  notes: string | null;
}

export interface StaffDetails {
  member: { userId: number; name: string | null; mobile: string; role: string; status: string };
  profile: StaffProfile;
  currentSalary: string | null;
  salaryHistory: { id: number; monthlyAmount: string; effectiveFrom: string; note: string | null; createdAt: string }[];
}

export type PaymentKind = 'SALARY' | 'ADVANCE' | 'BONUS' | 'DEDUCTION';
export type PaymentMethod = 'CASH' | 'UPI' | 'BANK';

/** One person's salary month: due = salary + bonus − deductions; paid = salary paid + advances; balance = due − paid. */
export interface SalaryMonthRow {
  userId: number;
  name: string;
  role: string;
  status: string;
  salary: string | null;
  bonus: string;
  deductions: string;
  salaryPaid: string;
  advances: string;
  due: string;
  paid: string;
  balance: string;
}

export interface SalaryPayment {
  id: number;
  kind: PaymentKind;
  amount: string;
  paidOn: string;
  method: PaymentMethod | null;
  note: string | null;
}

export const salaryApi = {
  summary: (month: string) =>
    apiClient.get<{ month: string; data: SalaryMonthRow[]; totals: { due: string; paid: string; balance: string } }>('/team/salaries', { params: { month } }).then((r) => r.data),
  details: (userId: number) => apiClient.get<StaffDetails>(`/team/${userId}/details`).then((r) => r.data),
  saveProfile: (userId: number, profile: StaffProfile) => apiClient.put<StaffDetails>(`/team/${userId}/profile`, profile).then((r) => r.data),
  setSalary: (userId: number, input: { monthlyAmount: string; effectiveFrom: string; note?: string | null }) =>
    apiClient.post<StaffDetails>(`/team/${userId}/salary`, input).then((r) => r.data),
  removeSalary: (userId: number, id: number) => apiClient.delete<StaffDetails>(`/team/${userId}/salary/${id}`).then((r) => r.data),
  payments: (userId: number, month: string) =>
    apiClient.get<{ month: string; summary: SalaryMonthRow | null; data: SalaryPayment[] }>(`/team/${userId}/payments`, { params: { month } }).then((r) => r.data),
  addPayment: (userId: number, input: { month: string; kind: PaymentKind; amount: string; paidOn: string; method?: PaymentMethod | null; note?: string | null }) =>
    apiClient.post(`/team/${userId}/payments`, input).then((r) => r.data),
  removePayment: (userId: number, id: number) => apiClient.delete(`/team/${userId}/payments/${id}`).then((r) => r.data),
};

/** This month in India, "YYYY-MM". */
export const currentMonth = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 7);
export const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
/** "2026-11" → "November 2026". */
export const monthName = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
export const rupees = (v: string | null) => (v === null ? '—' : `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`);
