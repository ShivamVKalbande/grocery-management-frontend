import { VoiceSearchButton } from '../../features/voice/VoiceSearchButton';
import { useCanSeeCosts } from '../../hooks/useCanSeeCosts';
import { useDeferredValue, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ProductNames } from '../../components/ProductNames';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { masterApi, type AddFromMasterItem, type MasterItem } from '../../features/master/masterApi';
import { MasterItemModal } from '../../features/master/MasterItemModal';
import { apiErrorMessage } from '../../services/apiClient';

const MONEY = /^\d{1,8}(\.\d{1,2})?$/;
const QTY = /^\d{1,9}(\.\d{1,3})?$/;
type Prices = Omit<AddFromMasterItem, 'masterProductId' | 'purchasePrice'> & { purchasePrice: string };
const EMPTY: Prices = { mrp: '', purchasePrice: '', sellingPrice: '', openingStock: '0', minStockThreshold: '0' };

/** What's wrong with one item's prices, if anything. */
function problemOf(p: Prices, costs = true): string | null {
  if (p.mrp && !MONEY.test(p.mrp)) return 'MRP: an amount like 28 or 27.50';
  if (costs && (!MONEY.test(p.purchasePrice) || Number(p.purchasePrice) <= 0)) return 'Enter what you pay for one';
  if (!MONEY.test(p.sellingPrice) || Number(p.sellingPrice) <= 0) return 'Enter your selling price';
  if (p.mrp && Number(p.sellingPrice) > Number(p.mrp)) return `Selling price is more than the MRP ₹${p.mrp}`;
  if (!QTY.test(p.openingStock)) return 'Stock: a number like 12';
  if (!QTY.test(p.minStockThreshold)) return 'Minimum: a number like 5';
  return null;
}

/**
 * The shared master product list: pick items, type your own MRP, prices and stock, and they're in your shop —
 * names in three languages, size, category and search words already filled in. Missing something? Suggest it:
 * you can sell it straight away, and other shops get it once the platform admin approves it.
 */
export default function MasterListPage() {
  const queryClient = useQueryClient();
  const costs = useCanSeeCosts();
  const [q, setQ] = useState('');
  const query = useDeferredValue(q.trim());
  const [category, setCategory] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Map<number, { item: MasterItem; prices: Prices }>>(new Map());
  const [suggesting, setSuggesting] = useState<{ sizeOf?: MasterItem } | null>(null);
  const [fixing, setFixing] = useState<MasterItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['master', 'shop', { query, category, page }],
    queryFn: () => masterApi.list({ q: query || undefined, category: category || undefined, page, limit: 50 }),
    placeholderData: keepPreviousData,
  });
  const rows = (data?.data ?? []).filter((m) => !onlyMine || m.mine);

  const toggle = (m: MasterItem) =>
    setPicked((s) => {
      const next = new Map(s);
      if (next.has(m.id)) next.delete(m.id);
      else next.set(m.id, { item: m, prices: { ...EMPTY } });
      return next;
    });
  const setPrice = (id: number, k: keyof Prices, value: string) =>
    setPicked((s) => {
      const next = new Map(s);
      const cur = next.get(id)!;
      next.set(id, { ...cur, prices: { ...cur.prices, [k]: value.trim() } });
      return next;
    });

  const list = [...picked.values()];
  const anyProblem = list.some((p) => problemOf(p.prices, costs));

  const add = async () => {
    setTried(true);
    if (anyProblem) return;
    setSaving(true);
    try {
      const res = await masterApi.addToShop(list.map(({ item, prices: { purchasePrice, ...prices } }) => ({ masterProductId: item.id, ...prices, ...(costs ? { purchasePrice } : {}), mrp: prices.mrp || null })));
      toast.success(res.data.length === 1 ? `${res.data[0].name} added to your shop` : `${res.data.length} products added to your shop`);
      setPicked(new Map());
      setTried(false);
      await queryClient.invalidateQueries({ queryKey: ['master'] });
      await queryClient.invalidateQueries({ queryKey: ['products'] });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const afterSuggest = async (m: MasterItem) => {
    setSuggesting(null);
    await queryClient.invalidateQueries({ queryKey: ['master'] });
    toast.success(`${m.name}${m.sizeLabel ? ` ${m.sizeLabel}` : ''} suggested — you can add it to your shop now`);
    setPicked((s) => new Map(s).set(m.id, { item: m, prices: { ...EMPTY } }));
  };

  return (
    <div className={list.length ? 'pb-8' : ''}>
      <Link to="/vendor/products" className="text-sm text-ink-soft hover:text-ink">
        ← Products
      </Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold">Add from master list</h1>
          <p className="mt-1 max-w-2xl text-ink-soft">
            Tick the items you sell and type your own prices and stock. Names in Marathi and Hindi, size, category and search words are already filled in.
          </p>
        </div>
        <Button variant="outline" onClick={() => setSuggesting({})}>
          Suggest a new item
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-6">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="master-search" className="text-sm font-medium text-ink-soft">
            Find
          </label>
          <div className="flex gap-2">
          <input
            id="master-search"
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Name in any language, brand, size"
            className="field w-72"
          />
          <VoiceSearchButton
            onTerm={(t) => {
              setQ(t);
              setPage(1);
            }}
          />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="master-category" className="text-sm font-medium text-ink-soft">
            Category
          </label>
          <select
            id="master-category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="field w-52"
          >
            <option value="">All</option>
            {data?.categories?.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
          Only my suggestions
        </label>
      </div>

      <div className="mt-5 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="w-10 px-3 py-2 sm:px-4" />
              <th className="px-4 py-2 font-medium">Item</th>
              <th className="hidden px-4 py-2 font-medium sm:table-cell">Brand · category</th>
              <th className="px-4 py-2 font-medium">Sold by</th>
              <th className="px-4 py-2 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-ink-soft">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-ink-soft">
                  {query ? `Nothing found for “${query}”. ` : 'The list is empty. '}
                  <button className="link" onClick={() => setSuggesting({})}>
                    Suggest it
                  </button>
                </td>
              </tr>
            )}
            {rows.map((m) => {
              const inShop = !!m.myProductId;
              const canPick = !inShop && m.status !== 'REJECTED';
              return (
                <tr key={m.id} className={picked.has(m.id) ? 'bg-pen-tint/60' : ''}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Pick ${m.name}${m.sizeLabel ? ` ${m.sizeLabel}` : ''}`}
                      checked={picked.has(m.id)}
                      disabled={!canPick}
                      onChange={() => toggle(m)}
                      className="h-4 w-4"
                    />
                  </td>
                  <td className={`px-4 py-3 ${m.sizeOf ? 'pl-8' : ''}`}>
                    <ProductNames name={m.sizeOf ? `↳ ${m.name}` : m.name} size={m.sizeLabel} nameMr={m.sizeOf ? null : m.nameMr} nameHi={m.sizeOf ? null : m.nameHi} />
                  </td>
                  <td className="hidden px-4 py-3 text-ink-soft sm:table-cell">{[m.brand, m.categoryName].filter(Boolean).join(' · ') || '—'}</td>
                  <td className="px-4 py-3">{m.unit}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                      {inShop && <Badge tone="leaf">In your shop</Badge>}
                      {m.status === 'PENDING' && <Badge tone="turmeric">Waiting for approval</Badge>}
                      {m.status === 'REJECTED' && <Badge tone="brick">Not approved: {m.rejectReason}</Badge>}
                      {m.mine && m.status !== 'APPROVED' && (
                        <button className="link" onClick={() => setFixing(m)}>
                          {m.status === 'REJECTED' ? 'Fix and send again' : 'Edit'}
                        </button>
                      )}
                      {m.status === 'APPROVED' && !m.sizeOf && m.sizeLabel && (
                        <button className="text-ink-soft underline underline-offset-2 hover:text-ink" onClick={() => setSuggesting({ sizeOf: m })}>
                          Suggest another size
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {data && data.totalPages > 1 && (
        <div className="mt-3 flex items-center gap-4 text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="underline disabled:opacity-40">
            ← Previous
          </button>
          <span className="text-ink-soft">
            Page {page} of {data.totalPages}
          </span>
          <button disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)} className="underline disabled:opacity-40">
            Next →
          </button>
        </div>
      )}

      {list.length > 0 && (
        <section className="mt-8 overflow-hidden rounded-panel border border-pen/30" aria-label="Your prices">
          <div className="border-b border-pen/20 bg-pen-tint px-4 py-3">
            <h2 className="font-medium">
              Your prices and stock — {list.length} {list.length === 1 ? 'item' : 'items'}
            </h2>
          </div>
          <div className="divide-y divide-ink/10">
            {list.map(({ item, prices }) => {
              const problem = tried ? problemOf(prices, costs) : null;
              const label = `${item.name}${item.sizeLabel ? ` ${item.sizeLabel}` : ''}`;
              const box = (k: keyof Prices, text: string, placeholder = '') => (
                <label className="flex flex-col gap-1 text-xs text-ink-soft">
                  {text}
                  <input
                    inputMode="decimal"
                    aria-label={`${text} — ${label}`}
                    value={prices[k] ?? ''}
                    placeholder={placeholder}
                    onChange={(e) => setPrice(item.id, k, e.target.value)}
                    className="field field-sm num w-24 text-right text-sm text-ink"
                  />
                </label>
              );
              return (
                <div key={item.id} className="flex flex-wrap items-end gap-x-5 gap-y-3 px-4 py-3">
                  <div className="min-w-48 flex-1">
                    <ProductNames name={item.name} size={item.sizeLabel} />
                    <span className="text-xs text-ink-soft">per {item.unit}</span>
                    {problem && <p className="mt-1 text-sm text-brick">{problem}</p>}
                  </div>
                  {box('mrp', 'MRP ₹', 'none')}
                  {costs && box('purchasePrice', 'You pay ₹')}
                  {box('sellingPrice', 'You sell ₹')}
                  {box('openingStock', `Stock (${item.unit})`)}
                  {box('minStockThreshold', 'Warn below')}
                  <button className="pb-2 text-sm text-ink-soft underline hover:text-brick" onClick={() => toggle(item)}>
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-ink/15 px-4 py-3">
            <Button variant="pen" loading={saving} onClick={add}>
              Add {list.length} to my shop
            </Button>
            <span className="text-sm text-ink-soft">Customers see them straight away.</span>
          </div>
        </section>
      )}

      {suggesting && (
        <MasterItemModal
          title={suggesting.sizeOf ? `Suggest a size — ${suggesting.sizeOf.name}` : 'Suggest a new item'}
          sizeOf={suggesting.sizeOf}
          intro="You can add it to your shop straight away. Other shops see it once the platform admin approves it."
          submitLabel="Suggest"
          onSubmit={async (input) => afterSuggest(await masterApi.suggest(input))}
          onClose={() => setSuggesting(null)}
        />
      )}
      {fixing && (
        <MasterItemModal
          title={`Edit suggestion — ${fixing.name}`}
          item={fixing}
          intro={fixing.status === 'REJECTED' ? `Not approved: ${fixing.rejectReason}. Fix it and it goes back for approval.` : undefined}
          submitLabel={fixing.status === 'REJECTED' ? 'Send again' : 'Save'}
          onSubmit={async (input) => {
            await masterApi.updateOwn(fixing.id, input);
            setFixing(null);
            await queryClient.invalidateQueries({ queryKey: ['master'] });
            await queryClient.invalidateQueries({ queryKey: ['products'] });
            toast.success('Saved');
          }}
          onClose={() => setFixing(null)}
        />
      )}
    </div>
  );
}
