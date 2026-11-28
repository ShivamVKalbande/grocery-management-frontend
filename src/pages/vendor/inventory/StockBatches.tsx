import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '../../../features/inventory/inventoryApi';

const trimQty = (q: string) => q.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');

/**
 * "What's on the shelf, by what you paid": one line per delivery, oldest first. The oldest is sold first,
 * so profit on each sale uses what that stock really cost.
 */
export function StockBatches({ productId, unit }: { productId: number; unit: string }) {
  const { data } = useQuery({ queryKey: ['inventory', 'status', productId], queryFn: () => inventoryApi.getForProduct(productId) });
  const batches = data?.batches ?? [];
  if (!data) return null;
  if (batches.length === 0) return <p className="text-sm text-ink-soft">No stock on the shelf.</p>;
  // Staff who may not see purchase prices: just the deliveries, oldest first.
  const hidden = !!data.costsHidden;
  return (
    <div>
      <p className="text-sm font-medium">{hidden ? 'On the shelf, oldest first' : 'On the shelf, by what you paid'}</p>
      <ul className="mt-1 divide-y divide-ink/10 border border-ink/15 text-sm rounded-panel overflow-hidden" aria-label={hidden ? 'Stock on the shelf' : 'Stock by purchase price'}>
        {batches.map((b, i) => (
          <li key={b.id} className="flex justify-between gap-3 px-3 py-2">
            <span>
              <span className="num font-medium">
                {trimQty(b.quantityLeft)} {unit}
              </span>{' '}
              {hidden ? (
                <span className="text-ink-soft">{b.source === 'OPENING' ? 'opening stock' : 'came in'}</span>
              ) : (
                <>
                  bought at <span className="num">{b.purchasePrice ? `₹${b.purchasePrice}` : 'price not filled in yet'}</span>
                </>
              )}
              {i === 0 && batches.length > 1 && <span className="ml-2 text-xs text-leaf-deep">sold next</span>}
            </span>
            <span className="text-xs text-ink-soft">{new Date(b.receivedAt).toLocaleDateString()}</span>
          </li>
        ))}
      </ul>
      {batches.length > 1 && !hidden && <p className="mt-1 text-xs text-ink-soft">Older stock is sold first, so your profit uses what each piece really cost.</p>}
    </div>
  );
}
