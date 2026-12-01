import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OrderDetail } from '../../../features/orders/types';
import { paymentsApi } from '../../../features/payments/paymentsApi';
import { UpiCheck, UpiToCheckList } from './UpiCheck';

vi.mock('../../../features/payments/paymentsApi', () => ({ paymentsApi: { confirmUpi: vi.fn(), upiNotReceived: vi.fn(), upiWaiting: vi.fn() } }));

const order = (customerPaidAt: string | null) =>
  ({
    id: 7,
    orderNumber: 'SHIV001-ORD-000007',
    status: 'ACCEPTED',
    grandTotal: '91.00',
    payment: { method: 'ONLINE', status: 'PENDING', channel: 'UPI', customerPaidAt, customerRef: customerPaidAt ? '412345678901' : null },
    items: [],
  }) as unknown as OrderDetail;

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  vi.mocked(paymentsApi.confirmUpi).mockResolvedValue({ status: 'PAID', invoiceNumber: 'SHIV001-INV-000001' });
  vi.mocked(paymentsApi.upiNotReceived).mockResolvedValue({ status: 'PENDING' });
});

describe('UPI check on an order', () => {
  it("shows the customer's reference and confirms after asking to check the UPI app", async () => {
    wrap(<UpiCheck order={order('2026-12-01T07:00:00Z')} canConfirm />);
    expect(screen.getByText('412345678901')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Payment received' }));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('₹91.00'));
    await waitFor(() => expect(paymentsApi.confirmUpi).toHaveBeenCalledWith(7));
    await userEvent.click(screen.getByRole('button', { name: 'Not received' }));
    await waitFor(() => expect(paymentsApi.upiNotReceived).toHaveBeenCalledWith(7));
  });

  it('has no "Not received" before the customer says they paid', () => {
    wrap(<UpiCheck order={order(null)} canConfirm />);
    expect(screen.queryByRole('button', { name: 'Not received' })).toBeNull();
    expect(screen.getByText(/hasn’t paid yet/)).toBeTruthy();
  });

  it('staff see the state but no confirm buttons', () => {
    wrap(<UpiCheck order={order('2026-12-01T07:00:00Z')} canConfirm={false} />);
    expect(screen.queryByRole('button', { name: 'Payment received' })).toBeNull();
    expect(screen.getByText(/owner or a manager confirms/)).toBeTruthy();
  });

  it('lists only the payments customers say they made', async () => {
    vi.mocked(paymentsApi.upiWaiting).mockResolvedValue([
      { orderId: 7, orderNumber: 'SHIV001-ORD-000007', orderStatus: 'PLACED', amount: '91.00', customer: { name: 'Rahul', mobile: '98' }, customerPaidAt: '2026-12-01T07:00:00Z', customerRef: null, placedAt: '' },
      { orderId: 8, orderNumber: 'SHIV001-ORD-000008', orderStatus: 'PLACED', amount: '20.00', customer: { name: 'Asha', mobile: '97' }, customerPaidAt: null, customerRef: null, placedAt: '' },
    ]);
    wrap(<UpiToCheckList />);
    expect(await screen.findByRole('link', { name: 'SHIV001-ORD-000007' })).toBeTruthy();
    expect(screen.queryByText('SHIV001-ORD-000008')).toBeNull();
  });
});
