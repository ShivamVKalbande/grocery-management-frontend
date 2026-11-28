import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { OrderStatusBadge } from '../../components/ui/Badge';
import { ordersApi } from '../../features/orders/ordersApi';

export default function CustomerOrdersPage() {
  const { data, isLoading } = useQuery({ queryKey: ['orders', 'mine'], queryFn: () => ordersApi.list({ limit: 50 }) });

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-4xl font-bold">My orders</h1>
      {isLoading && <p className="mt-4 text-ink-soft">Loading…</p>}
      {!isLoading && data?.data.length === 0 && (
        <p className="mt-4 text-ink-soft">
          You haven't ordered yet.{' '}
          <Link to="/app/products" className="font-medium text-turmeric-deep underline underline-offset-2">
            Start shopping
          </Link>
        </p>
      )}
      <div className="mt-6 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
        {data?.data.map((o) => (
          <Link key={o.id} to={`/app/orders/${o.id}`} className="flex items-center justify-between gap-3 px-4 py-4 hover:bg-turmeric-tint">
            <div>
              <div className="num font-medium">{o.orderNumber}</div>
              <div className="text-sm text-ink-soft">{new Date(o.createdAt).toLocaleString()}</div>
            </div>
            <div className="text-right">
              <div className="num font-medium">₹{o.grandTotal}</div>
              <OrderStatusBadge status={o.status} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
