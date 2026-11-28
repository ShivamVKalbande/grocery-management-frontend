import { useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import { productsApi } from '../../../features/products/productsApi';
import type { Product } from '../../../features/products/types';
import { apiErrorMessage } from '../../../services/apiClient';
import { fromUnits, isMoney, isValidQuantity, multiplyMoneyByQuantity, toUnits } from '../../../utils/money';

interface Row {
  key: number;
  minQuantity: string;
  unitPrice: string;
  total: string; // what that whole quantity costs; typing here fills in the price per unit
}

const trimQty = (q: string) => q.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');

/** total ÷ quantity, only when it comes out to whole paise (₹356 for 10 KG → 35.60; ₹100 for 3 KG → null). */
export function perUnitFromTotal(total: string, quantity: string): string | null {
  if (!isMoney(total) || !isValidQuantity(quantity)) return null;
  const scaled = toUnits(total, 2) * 1000n;
  const q = toUnits(quantity, 3);
  return scaled % q === 0n ? fromUnits(scaled / q, 2) : null;
}

let nextKey = 1;
const toRow = (minQuantity: string, unitPrice: string): Row => ({
  key: nextKey++,
  minQuantity: trimQty(minQuantity),
  unitPrice,
  total: isValidQuantity(minQuantity) && isMoney(unitPrice) ? multiplyMoneyByQuantity(unitPrice, minQuantity) : '',
});

/**
 * Quantity price slabs ("from 10 KG, ₹35.60 per KG"). Below every slab the normal selling price applies.
 * The server picks the slab for each order; this only edits the list and previews what it means.
 */
export function PriceTiersSection({ product, onChanged }: { product: Product; onChanged: () => void }) {
  const [rows, setRows] = useState<Row[]>(() => (product.priceTiers ?? []).map((t) => toRow(t.minQuantity, t.unitPrice)));
  const [saving, setSaving] = useState(false);
  const unit = product.unit;

  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const problemOf = (r: Row): string | null => {
    if (!isValidQuantity(r.minQuantity)) return 'Enter the quantity this price starts at';
    if (!isMoney(r.unitPrice) || toUnits(r.unitPrice, 2) <= 0n) {
      return r.total ? `₹${r.total} for ${r.minQuantity} ${unit} doesn’t come to whole paise per ${unit}. Enter the price per ${unit} instead.` : `Enter the price per ${unit}`;
    }
    if (rows.filter((o) => isValidQuantity(o.minQuantity) && toUnits(o.minQuantity, 3) === toUnits(r.minQuantity, 3)).length > 1) return 'Two slabs start at this quantity';
    return null;
  };
  const problems = rows.map(problemOf);
  const valid = problems.every((p) => p === null);

  const preview = valid
    ? [...rows].sort((a, b) => (toUnits(a.minQuantity, 3) < toUnits(b.minQuantity, 3) ? -1 : 1))
    : [];

  const save = async () => {
    setSaving(true);
    try {
      await productsApi.setPriceTiers(
        product.id,
        rows.map((r) => ({ minQuantity: r.minQuantity, unitPrice: r.unitPrice }))
      );
      toast.success(rows.length ? 'Quantity prices saved' : 'Quantity prices removed');
      onChanged();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h3 className="font-display text-xl font-bold">Price by quantity</h3>
      <p className="mt-1 text-sm text-ink-soft">
        A lower price per {unit} when someone buys a lot. For example: from 10 {unit}, ₹35.60 per {unit}. Anyone buying less pays the normal ₹{product.sellingPrice} per {unit}.
      </p>

      {rows.length > 0 && (
        <div className="mt-3 flex flex-col gap-3">
          {rows.map((r, i) => (
            <div key={r.key} className="border border-ink/15 px-3 py-3 rounded-panel">
              <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-ink-soft">From ({unit})</span>
                  <input
                    aria-label={`Slab ${i + 1} from quantity`}
                    inputMode="decimal"
                    value={r.minQuantity}
                    onChange={(e) => {
                      const minQuantity = e.target.value.trim();
                      const total = isValidQuantity(minQuantity) && isMoney(r.unitPrice) ? multiplyMoneyByQuantity(r.unitPrice, minQuantity) : r.total;
                      update(r.key, { minQuantity, total });
                    }}
                    className="field field-sm num w-24"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-ink-soft">Price per {unit} (₹)</span>
                  <input
                    aria-label={`Slab ${i + 1} price per unit`}
                    inputMode="decimal"
                    value={r.unitPrice}
                    onChange={(e) => {
                      const unitPrice = e.target.value.trim();
                      const total = isValidQuantity(r.minQuantity) && isMoney(unitPrice) ? multiplyMoneyByQuantity(unitPrice, r.minQuantity) : '';
                      update(r.key, { unitPrice, total });
                    }}
                    className="field field-sm num w-28"
                  />
                </label>
                <span className="pb-1 text-sm text-ink-soft">or</span>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-ink-soft">Total for that quantity (₹)</span>
                  <input
                    aria-label={`Slab ${i + 1} total for that quantity`}
                    inputMode="decimal"
                    value={r.total}
                    onChange={(e) => {
                      const total = e.target.value.trim();
                      update(r.key, { total, unitPrice: perUnitFromTotal(total, r.minQuantity) ?? '' });
                    }}
                    className="field field-sm num w-28"
                  />
                </label>
                <button
                  className="pb-1 text-sm font-medium text-brick underline underline-offset-2"
                  onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                >
                  Remove
                </button>
              </div>
              {problems[i] ? (
                <p className="mt-2 text-sm text-brick">{problems[i]}</p>
              ) : (
                toUnits(r.unitPrice, 2) > toUnits(product.sellingPrice, 2) && (
                  <p className="mt-2 text-sm text-turmeric-deep">This is more than the normal price per {unit}: buying more will cost more per {unit}.</p>
                )
              )}
            </div>
          ))}
        </div>
      )}

      {preview.length > 0 && (
        <p className="mt-3 text-sm">
          <span className="text-ink-soft">Customers pay: </span>
          <span className="num">
            1 {unit} ₹{product.sellingPrice}
            {preview.map((r) => ` · ${r.minQuantity} ${unit} or more: ₹${r.unitPrice} per ${unit} (${r.minQuantity} ${unit} = ₹${multiplyMoneyByQuantity(r.unitPrice, r.minQuantity)})`)}
          </span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => setRows((rs) => [...rs, { key: nextKey++, minQuantity: '', unitPrice: '', total: '' }])} disabled={rows.length >= 10}>
          Add a quantity price
        </Button>
        <Button variant="pen" onClick={save} loading={saving} disabled={!valid}>
          Save quantity prices
        </Button>
      </div>
      <p className="mt-2 text-xs text-ink-soft">An offer or a customer’s own discount is then taken off this price. Use “What will a customer pay?” below to check.</p>
    </div>
  );
}
