import { useQuery } from '@tanstack/react-query';
import { Badge } from '../../../components/ui/Badge';
import { reportsApi } from '../../../features/reports/reportsApi';
import { rangeParams, type DateRange } from '../../../utils/dateRange';
import { Tile } from './Tiles';

export function PaymentsTab({ range }: { range: DateRange }) {
  const params = rangeParams(range);
  const { data, isLoading } = useQuery({ queryKey: ['reports', 'payments', params], queryFn: () => reportsApi.payments(params) });
  if (isLoading || !data) return <p className="text-ink-soft">Loading…</p>;
  const s = data.summary;

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Cash received" value={`₹${s.cashSales}`} />
        <Tile label="Online received" value={`₹${s.onlineSales}`} />
        <Tile label="Still to collect" value={`₹${s.pendingAmount}`} hint={`${s.pendingCount} payment${s.pendingCount === 1 ? '' : 's'} pending`} />
        <Tile label="Payments received" value={s.successfulCount} />
      </div>
      <div className="mt-6 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Method</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">Count</th>
              <th className="px-4 py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {data.breakdown.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-4 text-center text-ink-soft">
                  No payments in this period.
                </td>
              </tr>
            )}
            {data.breakdown.map((b) => (
              <tr key={`${b.method}-${b.status}`}>
                <td className="px-4 py-2">{b.method === 'CASH' ? 'Cash' : 'Online'}</td>
                <td className="px-4 py-2">
                  <Badge tone={b.status === 'PAID' ? 'leaf' : b.status === 'FAILED' ? 'brick' : 'turmeric'}>{b.status}</Badge>
                </td>
                <td className="num px-4 py-2">{b.count}</td>
                <td className="num px-4 py-2 text-right">₹{b.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
