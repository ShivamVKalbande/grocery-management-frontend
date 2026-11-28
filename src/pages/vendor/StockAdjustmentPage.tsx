import { VoiceSearchButton } from '../../features/voice/VoiceSearchButton';
import { ReasonPicker } from '../../features/inventory/ReasonPicker';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ProductNames } from '../../components/ProductNames';
import { Button } from '../../components/ui/Button';
import { categoriesApi } from '../../features/categories/categoriesApi';
import { inventoryApi } from '../../features/inventory/inventoryApi';
import type { StockCountResult } from '../../features/inventory/types';
import { productsApi } from '../../features/products/productsApi';
import type { Product } from '../../features/products/types';
import { apiErrorMessage } from '../../services/apiClient';

const QTY = /^\d{1,9}(\.\d{1,3})?$/;
const trim = (q: string) => q.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');

/** Every product in the shop (the API serves 100 per page). */
async function allProducts(): Promise<Product[]> {
  const first = await productsApi.list({ limit: 100, page: 1 });
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) => productsApi.list({ limit: 100, page: i + 2 }))
  );
  return [first, ...rest].flatMap((p) => p.data);
}

/**
 * Stock adjustment: count what is on the shelf and type it in. Only the products you type a number for change;
 * each difference is logged as an adjustment. This is how small weighing differences (10 kg ordered, 10.010 given)
 * are corrected — once in a while, for all products at once, not on every order.
 */
export default function StockAdjustmentPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [counted, setCounted] = useState<Record<number, string>>({});
  const [reason, setReason] = useState('');
  const [result, setResult] = useState<StockCountResult | null>(null);

  const { data: products, isLoading } = useQuery({ queryKey: ['products', 'stock-adjustment'], queryFn: allProducts });
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list });

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (products ?? []).filter(
      (p) =>
        (!categoryId || String(p.categoryId) === categoryId) &&
        (!q || [p.name, p.nameHi, p.nameMr, p.productCode, p.keywords].some((v) => v?.toLowerCase().includes(q)))
    );
  }, [products, search, categoryId]);

  const byId = useMemo(() => new Map((products ?? []).map((p) => [p.id, p])), [products]);
  const entered = Object.entries(counted).filter(([, v]) => v !== '');
  const invalid = entered.some(([, v]) => !QTY.test(v));
  const changes = entered.filter(([id, v]) => QTY.test(v) && Number(v) !== Number(byId.get(Number(id))?.currentStock));

  const save = useMutation({
    mutationFn: () =>
      inventoryApi.count(
        changes.map(([id, v]) => ({ productId: Number(id), countedStock: v })),
        reason.trim() || undefined
      ),
    onSuccess: (res) => {
      setResult(res);
      setCounted({});
      setReason('');
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      toast.success(res.changed.length === 1 ? 'Stock corrected for 1 product' : `Stock corrected for ${res.changed.length} products`);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <div className="pb-24">
      <h1 className="font-display text-4xl font-bold">Stock adjustment</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        Count what is on the shelf and type it in “Actually have”. Leave the rest empty. When you save, stock is set to what you counted
        — for example, sugar that was given a few grams extra on many orders.
      </p>

      {result && result.changed.length > 0 && (
        <div className="mt-5 border border-leaf/40 bg-leaf-tint px-4 py-3 text-sm rounded-panel" role="status">
          <strong className="font-medium">Saved.</strong>{' '}
          {result.changed.map((c) => `${c.name}: ${trim(c.before)} → ${trim(c.after)}`).join(' · ')}
          <button className="ml-3 text-ink-soft underline underline-offset-2" onClick={() => setResult(null)}>
            Close
          </button>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-6">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="stock-search" className="text-sm font-medium text-ink-soft">
            Find a product
          </label>
          <div className="flex gap-2">
            <input
              id="stock-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name in any language, or code"
              className="field w-64"
            />
            <VoiceSearchButton onTerm={setSearch} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="stock-category" className="text-sm font-medium text-ink-soft">
            Category
          </label>
          <select
            id="stock-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="field w-56"
          >
            <option value="">All</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 border border-ink/15 rounded-panel">
        <div className="hidden grid-cols-[1fr_9rem_10rem_8rem] gap-4 border-b border-ink/15 bg-paper-dim px-4 py-2 text-sm font-medium sm:grid">
          <span>Product</span>
          <span>In the system</span>
          <span>Actually have</span>
          <span>Difference</span>
        </div>
        {isLoading && <p className="px-4 py-6 text-center text-ink-soft">Loading…</p>}
        {!isLoading && shown.length === 0 && <p className="px-4 py-6 text-center text-ink-soft">No products match.</p>}
        <ul className="divide-y divide-ink/10">
          {shown.map((p) => {
            const v = counted[p.id] ?? '';
            const ok = QTY.test(v);
            const diff = ok ? Number(v) - Number(p.currentStock) : 0;
            return (
              <li key={p.id} className="grid grid-cols-2 items-center gap-x-4 gap-y-2 px-4 py-3 text-sm sm:grid-cols-[1fr_9rem_10rem_8rem]">
                <div className="col-span-2 sm:col-span-1">
                  <ProductNames name={p.name} size={p.sizeLabel} nameMr={p.nameMr} nameHi={p.nameHi} />
                </div>
                <div>
                  <span className="text-ink-soft sm:hidden">In the system: </span>
                  <span className="num">{trim(p.currentStock)}</span> <span className="text-ink-soft">{p.unit}</span>
                </div>
                <label className="flex items-center gap-2">
                  <input
                    inputMode="decimal"
                    aria-label={`Actually have of ${p.name}${p.sizeLabel ? ` ${p.sizeLabel}` : ""}`}
                    value={v}
                    placeholder="—"
                    onChange={(e) => setCounted((s) => ({ ...s, [p.id]: e.target.value.trim() }))}
                    className={`field field-sm num w-24 text-right ${
                      v && !ok ? 'field-error' : ''
                    }`}
                  />
                  <span className="text-ink-soft">{p.unit}</span>
                </label>
                <div className={`num ${diff < 0 ? 'text-brick' : diff > 0 ? 'text-leaf-deep' : 'text-ink-soft'}`}>
                  {v && !ok ? <span className="text-brick">Check the number</span> : ok && diff !== 0 ? `${diff > 0 ? '+' : '−'}${trim(Math.abs(diff).toFixed(3))} ${p.unit}` : ok ? 'No change' : ''}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-ink/15 bg-paper/95 px-4 py-3 backdrop-blur md:left-56">
        <div className="flex flex-wrap items-center gap-3">
          <ReasonPicker compact label="Reason" value={reason} onChange={setReason} />
          <Button variant="pen" loading={save.isPending} disabled={changes.length === 0 || invalid} onClick={() => save.mutate()}>
            {changes.length === 0 ? 'Nothing to save' : changes.length === 1 ? 'Save 1 change' : `Save ${changes.length} changes`}
          </Button>
        </div>
      </div>
    </div>
  );
}
