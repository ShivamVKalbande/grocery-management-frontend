import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { reportsApi } from '../../../features/reports/reportsApi';
import { rangeParams, type DateRange } from '../../../utils/dateRange';
import { averageMoney } from '../../../utils/money';
import { SalesBars } from './SalesBars';
import { Tile } from './Tiles';

export function SalesTab({ range }: { range: DateRange }) {
  const [groupBy, setGroupBy] = useState<'day' | 'month'>('day');
  const params = rangeParams(range);
  const { data, isLoading } = useQuery({ queryKey: ['reports', 'sales', groupBy, params], queryFn: () => reportsApi.sales({ ...params, groupBy }) });

  return (
    <div>
      <div className="flex gap-2 text-sm">
        {(['day', 'month'] as const).map((g) => (
          <button key={g} onClick={() => setGroupBy(g)} className={`rounded-control border px-3 py-1.5 font-medium ${groupBy === g ? 'border-pen bg-pen text-paper' : 'border-ink/25 hover:border-ink/60'}`}>
            By {g}
          </button>
        ))}
      </div>

      {isLoading && <p className="mt-4 text-ink-soft">Loading…</p>}
      {data && (
        <>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Tile label="Sales" value={`₹${data.totals.sales}`} hint="Cancelled orders excluded" />
            <Tile label="Orders" value={data.totals.orders} />
            <Tile label="Average order" value={`₹${averageMoney(data.totals.sales, data.totals.orders)}`} />
          </div>

          {data.points.length === 0 ? (
            <p className="mt-6 text-ink-soft">No sales in this period.</p>
          ) : (
            <>
              <div className="mt-6">
                <SalesBars points={data.points} />
              </div>
              <div className="mt-4 overflow-x-auto border border-ink/15 rounded-panel">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-ink/15 bg-paper-dim">
                    <tr>
                      <th className="px-4 py-2 font-medium">{groupBy === 'day' ? 'Day' : 'Month'}</th>
                      <th className="px-4 py-2 font-medium">Orders</th>
                      <th className="px-4 py-2 text-right font-medium">Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10">
                    {data.points.map((p) => (
                      <tr key={p.period}>
                        <td className="num px-4 py-2">{p.period}</td>
                        <td className="num px-4 py-2">{p.orderCount}</td>
                        <td className="num px-4 py-2 text-right">₹{p.sales}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
