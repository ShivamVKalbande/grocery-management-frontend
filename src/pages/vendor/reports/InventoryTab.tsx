import { trimQty } from '../../../utils/quantity';
import { statusText } from '../../../utils/statusText';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { inventoryApi } from '../../../features/inventory/inventoryApi';
import { reportsApi } from '../../../features/reports/reportsApi';

/** Stock is a "right now" view, so this tab ignores the date range. */
export function InventoryTab() {
  const [page, setPage] = useState(1);
  const { data: low } = useQuery({ queryKey: ['inventory', 'low-stock'], queryFn: inventoryApi.listLowStock });
  const { data: moves } = useQuery({ queryKey: ['reports', 'stock-movements', page], queryFn: () => reportsApi.stockMovements(page), placeholderData: keepPreviousData });

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="font-display text-2xl font-bold">Low stock now</h2>
        {low?.length === 0 && <p className="mt-2 text-sm text-ink-soft">Everything is above its minimum.</p>}
        {!!low?.length && (
          <div className="mt-3 divide-y divide-ink/10 border border-ink/15 text-sm rounded-panel overflow-hidden">
            {low.map((i) => (
              <div key={i.productId} className="flex items-center justify-between px-4 py-2">
                <span className="font-medium">{i.name}</span>
                <span className="num text-brick">
                  {trimQty(i.currentStock)} left <span className="text-ink-soft">(minimum {trimQty(i.minStockThreshold)})</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold">Recent stock movements</h2>
        <div className="mt-3 overflow-x-auto border border-ink/15 rounded-panel">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/15 bg-paper-dim">
              <tr>
                <th className="px-4 py-2 font-medium">When</th>
                <th className="px-4 py-2 font-medium">Product</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">Change</th>
                <th className="px-4 py-2 font-medium">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {moves?.data.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-4 text-center text-ink-soft">
                    No stock movements yet.
                  </td>
                </tr>
              )}
              {moves?.data.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2 whitespace-nowrap text-ink-soft">{new Date(m.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-2">{m.productName}</td>
                  <td className="px-4 py-2">{statusText(m.type)}</td>
                  <td className={`num px-4 py-2 ${Number(m.quantity) < 0 ? 'text-brick' : 'text-leaf-deep'}`}>
                    {Number(m.quantity) > 0 ? '+' : ''}
                    {m.quantity}
                  </td>
                  <td className="num px-4 py-2">{m.balanceAfter}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {moves && moves.totalPages > 1 && (
          <div className="mt-3 flex items-center gap-4 text-sm">
            <button className="link disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Newer
            </button>
            <span className="text-ink-soft">
              Page {moves.page} of {moves.totalPages}
            </span>
            <button className="link disabled:opacity-40" disabled={page >= moves.totalPages} onClick={() => setPage(page + 1)}>
              Older
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
