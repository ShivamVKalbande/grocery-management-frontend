import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ProductNames } from '../../../components/ProductNames';
import { Button } from '../../../components/ui/Button';
import { ordersApi } from '../../../features/orders/ordersApi';
import type { OrderDetail } from '../../../features/orders/types';
import { useAuth } from '../../../hooks/useAuth';
import { apiErrorCode, apiErrorMessage } from '../../../services/apiClient';

const PACKABLE = ['ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP'];
const QTY = /^\d{1,9}(\.\d{1,3})?$/;

/**
 * "What did you actually weigh out?" for loose items (sugar, rice, oil…). The customer's bill never changes —
 * they pay for what they ordered. Stock is reduced by what really left the shop, so it stays right.
 */
export function PackingPanel({ order }: { order: OrderDetail }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canApprove = user?.role === 'SHOP_OWNER' || user?.role === 'SHOP_MANAGER';
  const lines = order.items.filter((i) => i.weighed);
  const [values, setValues] = useState<Record<number, string>>(() =>
    Object.fromEntries(lines.map((i) => [i.productId, i.packedQuantity ?? i.quantity]))
  );
  const [overLimit, setOverLimit] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (approve: boolean) =>
      ordersApi.recordPacking(
        order.id,
        lines.map((i) => ({ productId: i.productId, packedQuantity: values[i.productId] })),
        approve
      ),
    onSuccess: () => {
      setOverLimit(null);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Packed weights saved — stock updated');
    },
    onError: (err) => {
      if (apiErrorCode(err) === 'OVER_WEIGH_LIMIT') setOverLimit(apiErrorMessage(err));
      else toast.error(apiErrorMessage(err));
    },
  });

  if (lines.length === 0 || !PACKABLE.includes(order.status)) {
    const recorded = lines.filter((i) => i.packedQuantity);
    if (recorded.length === 0) return null;
    return (
      <p className="mt-4 text-sm text-ink-soft">
        Weighed out:{' '}
        {recorded.map((i) => `${i.productName} ${i.packedQuantity} ${i.unit ?? ''}`.trim()).join(' · ')}
      </p>
    );
  }

  const invalid = lines.some((i) => !QTY.test(values[i.productId] ?? '') || Number(values[i.productId]) <= 0);

  return (
    <section className="mt-6 border border-ink/15" aria-label="Packed weights">
      <div className="border-b border-ink/15 bg-paper-dim px-4 py-2">
        <h2 className="font-medium">What did you weigh out?</h2>
        <p className="text-sm text-ink-soft">The customer still pays for what they ordered. This only keeps your stock right.</p>
      </div>
      <div className="divide-y divide-ink/10">
        {lines.map((i) => {
          const v = values[i.productId] ?? '';
          const diff = QTY.test(v) ? Number(v) - Number(i.quantity) : 0;
          const tooMuch = diff > Number(i.allowedDifference ?? 0) + 1e-9;
          return (
            <div key={i.productId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-40 flex-1">
                <ProductNames className="" name={i.productName} nameMr={i.productNameMr} nameHi={i.productNameHi} />
                <p className="text-xs text-ink-soft">
                  Ordered <span className="num">{i.quantity} {i.unit}</span> · up to{' '}
                  <span className="num">{i.allowedDifference} {i.unit}</span> extra is fine ({i.tolerancePercent}%)
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <span className="sr-only">Weighed out for {i.productName}</span>
                <input
                  inputMode="decimal"
                  aria-label={`Weighed out for ${i.productName}`}
                  value={v}
                  onChange={(e) => {
                    setOverLimit(null);
                    setValues((s) => ({ ...s, [i.productId]: e.target.value.trim() }));
                  }}
                  className={`num w-28 border-0 border-b bg-transparent px-0.5 py-1.5 text-right outline-none ${
                    tooMuch ? 'border-brick' : 'border-ink/25 focus:border-leaf-deep'
                  }`}
                />
                <span className="text-ink-soft">{i.unit}</span>
              </label>
              {QTY.test(v) && diff !== 0 && (
                <span className={`num text-sm ${tooMuch ? 'text-brick' : 'text-ink-soft'}`}>
                  {diff > 0 ? '+' : '−'}
                  {Math.abs(diff).toFixed(3)} {i.unit}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {overLimit && (
        <div role="alert" className="border-t border-brick/30 bg-brick-tint px-4 py-3 text-sm">
          {overLimit}
        </div>
      )}

      <div className="flex flex-wrap gap-3 border-t border-ink/15 px-4 py-3">
        <Button variant="ink" loading={save.isPending && !save.variables} disabled={invalid} onClick={() => save.mutate(false)}>
          Save weights
        </Button>
        {overLimit && canApprove && (
          <Button variant="turmeric" loading={save.isPending && !!save.variables} onClick={() => save.mutate(true)}>
            Approve the extra and save
          </Button>
        )}
      </div>
    </section>
  );
}
