import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '../../components/ui/Button';
import { inventoryApi } from '../../features/inventory/inventoryApi';
import type { MissingCost } from '../../features/inventory/types';
import { apiErrorMessage } from '../../services/apiClient';

const MONEY = /^\d{1,8}(\.\d{1,2})?$/;
const trimQty = (q: string) => q.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
const SOURCE: Record<MissingCost['source'], string> = {
  OPENING: 'Opening stock',
  PURCHASE: 'New stock arrived',
  ADD: 'Stock added',
  RETURN: 'Returned',
  CANCELLED_ORDER: 'Cancelled order',
  EXISTING: 'Stock already in the shop',
};

/**
 * Costs to fill in: stock that came in without a purchase price — usually a delivery a staff member recorded
 * (staff don't see or enter purchase prices unless the owner allows it). Until a price is filled in, sales of that
 * stock show in the profit report as "cost not known".
 */
export default function CostsToFillPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ['inventory', 'missing-costs'], queryFn: inventoryApi.listMissingCosts });

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl font-bold">Costs to fill in</h1>
      <p className="mt-2 text-ink-soft">
        Stock recorded without what you paid for it. Fill in what you paid for one of each, and the profit on everything already sold from it is worked out.
      </p>

      {isLoading && <p className="mt-6 text-ink-soft">Loading…</p>}
      {isError && <p className="mt-6 text-brick">Could not load the list.</p>}
      {data && data.length === 0 && (
        <p className="mt-8 border border-ink/15 p-6 text-ink-soft rounded-panel">Nothing to fill in — every delivery has its purchase price.</p>
      )}

      {data && data.length > 0 && (
        <ul className="mt-6 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
          {data.map((row) => (
            <CostRow
              key={row.batchId}
              row={row}
              onDone={() => {
                queryClient.invalidateQueries({ queryKey: ['inventory'] });
                queryClient.invalidateQueries({ queryKey: ['products'] });
                queryClient.invalidateQueries({ queryKey: ['reports'] });
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function CostRow({ row, onDone }: { row: MissingCost; onDone: () => void }) {
  const [price, setPrice] = useState(row.lastPurchasePrice ?? '');
  const [error, setError] = useState<string | null>(null);
  const name = row.sizeLabel ? `${row.name} ${row.sizeLabel}` : row.name;
  const unit = row.unit === 'PIECE' ? 'piece' : row.unit;

  const save = useMutation({
    mutationFn: () => inventoryApi.fillCost(row.batchId, price.trim()),
    onSuccess: (r) => {
      toast.success(r.salesUpdated > 0 ? `Saved — profit worked out for ${r.salesUpdated} sale${r.salesUpdated === 1 ? '' : 's'}` : 'Saved');
      onDone();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!MONEY.test(price.trim())) return setError('Enter a price like 42 or 42.50');
    setError(null);
    save.mutate();
  };

  const fieldId = `cost-${row.batchId}`;
  return (
    <li className="flex flex-col gap-3 p-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <div className="font-medium">{name}</div>
        <div className="text-sm text-ink-soft">
          <span className="num">{trimQty(row.quantityReceived)} {unit}</span> · {SOURCE[row.source]} · {new Date(row.receivedAt).toLocaleDateString()}
          {row.recordedBy && <> · by {row.recordedBy}</>}
        </div>
        {Number(row.quantityLeft) < Number(row.quantityReceived) && (
          <div className="text-xs text-ink-soft">
            {trimQty(row.quantityLeft)} {unit} still on the shelf — the rest is sold already.
          </div>
        )}
      </div>
      <form onSubmit={submit} className="flex items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={fieldId} className="text-sm font-medium text-ink-soft">
            You paid ₹ for one {unit}
          </label>
          <input
            id={fieldId}
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            aria-invalid={!!error}
            className={`field w-28 ${error ? 'field-error' : ''}`}
          />
          {row.lastPurchasePrice && <span className="text-xs text-ink-soft">Last time: ₹{row.lastPurchasePrice}</span>}
          {error && <span className="text-xs text-brick">{error}</span>}
        </div>
        <Button type="submit" loading={save.isPending}>
          Save
        </Button>
      </form>
    </li>
  );
}
