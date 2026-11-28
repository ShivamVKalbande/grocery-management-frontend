import { trimQty } from '../../../utils/quantity';
import { statusText } from '../../../utils/statusText';
import { reasonParts } from '../../../features/inventory/stockReasons';
import { useQuery } from '@tanstack/react-query';
import { Modal } from '../../../components/ui/Modal';
import { inventoryApi } from '../../../features/inventory/inventoryApi';
import type { Product } from '../../../features/products/types';

export function StockHistoryModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ['inventory', 'transactions', product.id],
    queryFn: () => inventoryApi.listTransactions(product.id, 1, 30),
  });

  return (
    <Modal title={`Stock history — ${product.name}`} onClose={onClose} accent="pen" size="xl">
      <div className="max-h-96 overflow-y-auto">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 border-b border-ink/15 bg-paper">
            <tr>
              <th className="py-2 pr-2 font-medium">Date</th>
              <th className="py-2 pr-2 font-medium">Type</th>
              <th className="py-2 pr-2 font-medium">Qty</th>
              <th className="py-2 pr-2 font-medium">Balance</th>
              <th className="py-2 font-medium">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {isLoading && (
              <tr>
                <td colSpan={5} className="py-4 text-center text-ink-soft">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && data?.data.length === 0 && (
              <tr>
                <td colSpan={5} className="py-4 text-center text-ink-soft">
                  No stock movements yet.
                </td>
              </tr>
            )}
            {data?.data.map((t) => (
              <tr key={t.id}>
                <td className="py-2 pr-2 whitespace-nowrap text-ink-soft">{new Date(t.createdAt).toLocaleString()}</td>
                <td className="py-2 pr-2">{statusText(t.type)}</td>
                <td className={`py-2 pr-2 num ${Number(t.quantity) < 0 ? 'text-brick' : 'text-leaf-deep'}`}>
                  {Number(t.quantity) > 0 ? '+' : ''}
                  {trimQty(t.quantity)}
                </td>
                <td className="py-2 pr-2 num">{trimQty(t.balanceAfter)}</td>
                <td className="py-2 text-ink-soft">
                  {(() => {
                    const r = reasonParts(t.reason);
                    if (!r) return '—';
                    return (
                      <>
                        <span className="text-ink">{r.main}</span>
                        {r.translated && <span className="block text-xs">{r.translated}</span>}
                      </>
                    );
                  })()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
