import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { reportsApi } from '../../../features/reports/reportsApi';
import { rangeParams, type DateRange } from '../../../utils/dateRange';
import { Tile } from './Tiles';
import { inrSigned } from '../../../utils/money';

const loss = (v: string) => v.startsWith('-');

export function ProfitTab({ range }: { range: DateRange }) {
  const [groupBy, setGroupBy] = useState<'day' | 'month'>('day');
  const params = rangeParams(range);
  const { data, isLoading } = useQuery({ queryKey: ['reports', 'profit', groupBy, params], queryFn: () => reportsApi.profit({ ...params, groupBy }) });
  if (isLoading || !data) return <p className="text-ink-soft">Loading…</p>;
  const t = data.totals;

  return (
    <div>
      <div className="flex gap-2 text-sm">
        {(['day', 'month'] as const).map((g) => (
          <button key={g} onClick={() => setGroupBy(g)} className={`rounded-control border px-3 py-1.5 font-medium ${groupBy === g ? 'border-pen bg-pen text-paper' : 'border-ink/25 hover:border-ink/60'}`}>
            By {g}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Sales" value={`₹${t.sales}`} hint="After discounts; cancelled orders excluded" />
        <Tile label="Cost of goods" value={`₹${t.cost}`} hint="What you paid for what you sold" />
        <Tile label="Profit" value={`₹${t.profit}`} />
        <Tile label="Margin" value={t.marginPercent === null ? '—' : `${t.marginPercent}%`} hint="Profit as a share of sales" />
      </div>

      {/* What the shop kept: profit on goods, less running costs and salaries. */}
      {t.expenses !== undefined && (
        <section aria-label="Net profit" className="mt-6 max-w-xl rounded-panel border border-ink/15">
          <dl className="divide-y divide-ink/10 text-sm">
            <div className="flex justify-between px-4 py-2.5">
              <dt>Profit on goods</dt>
              <dd className="num">₹{t.profit}</dd>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <dt>
                − Expenses <span className="text-ink-soft">(electricity, rent…)</span>
              </dt>
              <dd className="num">₹{t.expenses}</dd>
            </div>
            {t.salariesPaid !== null ? (
              <>
                <div className="flex justify-between px-4 py-2.5">
                  <dt>− Salaries paid</dt>
                  <dd className="num">₹{t.salariesPaid}</dd>
                </div>
                <div className="flex justify-between bg-paper-dim px-4 py-3 text-base font-semibold">
                  <dt>Net profit</dt>
                  <dd className={`num ${loss(t.netProfit ?? '') ? 'text-brick' : 'text-leaf-deep'}`}>{inrSigned(t.netProfit ?? '0')}</dd>
                </div>
              </>
            ) : (
              <div className="bg-paper-dim px-4 py-3">
                <div className="flex justify-between text-base font-semibold">
                  <dt>Profit after expenses</dt>
                  <dd className={`num ${loss(t.profitAfterExpenses) ? 'text-brick' : 'text-leaf-deep'}`}>{inrSigned(t.profitAfterExpenses)}</dd>
                </div>
                <p className="mt-1 text-xs text-ink-soft">Salaries aren’t taken off here — only the owner sees them.</p>
              </div>
            )}
          </dl>
        </section>
      )}

      {t.uncostedLines > 0 && (
        <p className="mt-4 border border-turmeric/50 bg-turmeric-tint px-4 py-3 text-sm rounded-panel">
          {t.uncostedLines} item{t.uncostedLines === 1 ? '' : 's'} sold in this period ha{t.uncostedLines === 1 ? 's' : 've'} no purchase price, so {t.uncostedLines === 1 ? 'it is' : 'they are'} left out of cost and profit (shown above only
          in Sales). Fill in the purchase price under Costs to fill in (or in Products) and these sales are counted.
        </p>
      )}

      {data.points.length === 0 ? (
        <p className="mt-6 text-ink-soft">No sales in this period.</p>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto border border-ink/15 rounded-panel">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/15 bg-paper-dim">
                <tr>
                  <th className="px-4 py-2 font-medium">{groupBy === 'day' ? 'Day' : 'Month'}</th>
                  <th className="px-4 py-2 font-medium">Orders</th>
                  <th className="px-4 py-2 text-right font-medium">Sales</th>
                  <th className="px-4 py-2 text-right font-medium">Cost</th>
                  <th className="px-4 py-2 text-right font-medium">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {data.points.map((p) => (
                  <tr key={p.period}>
                    <td className="num px-4 py-2">{p.period}</td>
                    <td className="num px-4 py-2">{p.orderCount}</td>
                    <td className="num px-4 py-2 text-right">₹{p.sales}</td>
                    <td className="num px-4 py-2 text-right">₹{p.cost}</td>
                    <td className={`num px-4 py-2 text-right font-medium ${loss(p.profit) ? 'text-brick' : ''}`}>₹{p.profit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mt-8 font-display text-2xl font-bold">Most profitable products</h2>
          <div className="mt-3 overflow-x-auto border border-ink/15 rounded-panel">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/15 bg-paper-dim">
                <tr>
                  <th className="px-4 py-2 font-medium">Product</th>
                  <th className="px-4 py-2 font-medium">Sold</th>
                  <th className="px-4 py-2 text-right font-medium">Sales</th>
                  <th className="px-4 py-2 text-right font-medium">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {data.topProducts.map((p) => (
                  <tr key={p.productName}>
                    <td className="px-4 py-2">
                      {p.productName}
                      {p.uncostedLines > 0 && <span className="ml-2 text-xs text-ink-soft">(some sales have no cost)</span>}
                    </td>
                    <td className="num px-4 py-2">{p.quantity}</td>
                    <td className="num px-4 py-2 text-right">₹{p.sales}</td>
                    <td className={`num px-4 py-2 text-right font-medium ${loss(p.profit) ? 'text-brick' : ''}`}>₹{p.profit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
