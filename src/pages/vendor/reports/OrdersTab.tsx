import { useQuery } from '@tanstack/react-query';
import { OrderStatusBadge } from '../../../components/ui/Badge';
import { reportsApi } from '../../../features/reports/reportsApi';
import { rangeParams, type DateRange } from '../../../utils/dateRange';
import { Tile } from './Tiles';

export function OrdersTab({ range }: { range: DateRange }) {
  const params = rangeParams(range);
  const { data, isLoading } = useQuery({ queryKey: ['reports', 'orders', params], queryFn: () => reportsApi.orders(params) });
  if (isLoading || !data) return <p className="text-ink-soft">Loading…</p>;

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Total orders" value={data.total} />
        <Tile label="Completed" value={data.completed} />
        <Tile label="Cancelled" value={data.cancelled} />
        <Tile label="Still open" value={data.pending} hint="Placed, accepted, preparing or ready" />
      </div>
      <div className="mt-6 max-w-sm divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
        {data.byStatus.length === 0 && <p className="px-4 py-3 text-sm text-ink-soft">No orders in this period.</p>}
        {data.byStatus.map((s) => (
          <div key={s.status} className="flex items-center justify-between px-4 py-2 text-sm">
            <OrderStatusBadge status={s.status} />
            <span className="num">{s.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
