import { statusText } from '../../utils/statusText';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/ui/Badge';
import { ordersApi } from '../../features/orders/ordersApi';
import { useAuth } from '../../hooks/useAuth';
import type { OrderStatus } from '../../features/orders/types';
import { UpiToCheckList } from './components/UpiCheck';

const STATUS_OPTIONS: OrderStatus[] = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'COMPLETED', 'CANCELLED'];

export default function OrdersPage() {
  const { user } = useAuth();
  const [status, setStatus] = useState<OrderStatus | ''>('');
  // Staff start on their own orders; the owner and managers see everything.
  const [assigned, setAssigned] = useState<'' | 'me' | 'none'>(user?.role === 'SHOP_STAFF' ? 'me' : '');

  const { data, isLoading } = useQuery({
    queryKey: ['orders', { status, assigned }],
    queryFn: () => ordersApi.list({ status: status || undefined, assigned: assigned || undefined, limit: 50 }),
    // New orders (and ones given to you automatically) arrive while the page is open: keep the list current.
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });

  return (
    <div>
      <h1 className="font-display text-4xl font-bold">Orders</h1>
      {(user?.role === 'SHOP_OWNER' || user?.role === 'SHOP_MANAGER') && <UpiToCheckList />}

      <div className="mt-6 flex flex-wrap gap-6">
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-ink-soft" htmlFor="status-filter">
          Status
        </label>
        <select
          id="status-filter"
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus | '')}
          className="field w-56"
        >
          <option value="">All</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {statusText(s)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-ink-soft" htmlFor="assigned-filter">
          Handled by
        </label>
        <select
          id="assigned-filter"
          value={assigned}
          onChange={(e) => setAssigned(e.target.value as '' | 'me' | 'none')}
          className="field w-56"
        >
          <option value="">Anyone</option>
          <option value="me">Me</option>
          <option value="none">Nobody yet</option>
        </select>
      </div>
      </div>

      <div className="mt-6 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Order</th>
              <th className="px-4 py-2 font-medium">Customer</th>
              <th className="px-4 py-2 font-medium">Handled by</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Total</th>
              <th className="px-4 py-2 font-medium">Placed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {isLoading && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-ink-soft">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && data?.data.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-ink-soft">
                  No orders match.
                </td>
              </tr>
            )}
            {data?.data.map((o) => (
              <tr key={o.id} className="hover:bg-paper-dim">
                <td className="px-4 py-3">
                  <Link to={`/vendor/orders/${o.id}`} className="num link whitespace-nowrap">
                    {o.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-3">{o.customerName ?? '—'}</td>
                <td className="px-4 py-3">
                  {o.assignedTo ? (o.assignedTo.userId === user?.userId ? 'You' : o.assignedTo.name) : <span className="text-turmeric-deep">Nobody yet</span>}
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 num">₹{o.grandTotal}</td>
                <td className="px-4 py-3 text-ink-soft">{new Date(o.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
