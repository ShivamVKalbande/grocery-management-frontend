import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ordersApi } from '../../../features/orders/ordersApi';
import type { OrderDetail, WorkloadRow } from '../../../features/orders/types';
import { useAuth } from '../../../hooks/useAuth';
import { OrderAssignment } from './OrderAssignment';

vi.mock('../../../hooks/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('../../../features/orders/ordersApi', () => ({
  ordersApi: { workload: vi.fn(), assign: vi.fn() },
}));
const asRole = (role: string, userId = 7) => vi.mocked(useAuth).mockReturnValue({ user: { userId, role } } as unknown as ReturnType<typeof useAuth>);

const wrap = (ui: ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{ui}</QueryClientProvider>);

const order = (over: Partial<OrderDetail> = {}): OrderDetail => ({
  id: 1,
  orderNumber: 'SHIV-ORD-000001',
  status: 'ACCEPTED',
  subtotal: '400.00',
  discountTotal: '0.00',
  grandTotal: '400.00',
  createdAt: '2026-11-14T10:00:00Z',
  payment: { method: 'CASH', status: 'PENDING' },
  assignedTo: null,
  items: [
    { productId: 11, productName: 'Sugar', unit: 'KG', quantity: '10.000', unitPrice: '40.00', discount: '0.00', lineTotal: '400.00' },
    { productId: 12, productName: 'Colgate', unit: 'PIECE', quantity: '1.000', unitPrice: '85.00', discount: '0.00', lineTotal: '85.00' },
  ],
  ...over,
});

const team: WorkloadRow[] = [
  { userId: 21, name: 'Y', role: 'SHOP_STAFF', openOrders: 1, lastAssignedAt: null, suggested: true },
  { userId: 20, name: 'X', role: 'SHOP_STAFF', openOrders: 4, lastAssignedAt: null, suggested: false },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(ordersApi.workload).mockResolvedValue(team);
  vi.mocked(ordersApi.assign).mockResolvedValue(order({ assignedTo: { userId: 21, name: 'Y', at: null } }));
});

describe('Who handles an order', () => {
  it('shows the owner each person’s open orders and gives the order to the least busy one in one click', async () => {
    asRole('SHOP_OWNER');
    wrap(<OrderAssignment order={order()} />);
    expect(await screen.findByRole('option', { name: 'Y — 1 open order (least busy)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'X — 4 open orders' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Give to Y (least busy)' }));
    await waitFor(() => expect(ordersApi.assign).toHaveBeenCalledWith(1, 21));
  });

  it('lets a manager move it to someone else from the list', async () => {
    asRole('SHOP_MANAGER');
    wrap(<OrderAssignment order={order({ assignedTo: { userId: 21, name: 'Y', at: null } })} />);
    await screen.findByRole('option', { name: 'X — 4 open orders' });
    await userEvent.selectOptions(screen.getByLabelText('Handled by'), '20');
    await waitFor(() => expect(ordersApi.assign).toHaveBeenCalledWith(1, 20));
  });

  it('lets staff take an unassigned order for themselves, but not see the team list', async () => {
    asRole('SHOP_STAFF', 21);
    wrap(<OrderAssignment order={order()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Take this order' }));
    await waitFor(() => expect(ordersApi.assign).toHaveBeenCalledWith(1, 21));
    expect(ordersApi.workload).not.toHaveBeenCalled();
  });

  it('offers staff nothing once someone else has it', () => {
    asRole('SHOP_STAFF', 21);
    wrap(<OrderAssignment order={order({ assignedTo: { userId: 20, name: 'X', at: null } })} />);
    expect(screen.getByText('X')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
