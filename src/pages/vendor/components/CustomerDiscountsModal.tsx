import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { PriceCheck } from '../../../components/PriceCheck';
import { discountLabel } from '../../../features/cart/priceNotes';
import { customersListApi, type CustomerDiscount, type CustomerRow, type NewCustomerDiscount } from '../../../features/customers/customersApi';
import { productsApi } from '../../../features/products/productsApi';
import type { Product } from '../../../features/products/types';
import { apiErrorMessage } from '../../../services/apiClient';
import { isMoney, toUnits } from '../../../utils/money';

type Scope = 'ALL' | 'ONE';

/** Checks a new discount the same way the server does, so mistakes show before saving. */
export function validateCustomerDiscount(scope: Scope, type: 'PERCENT' | 'FLAT', value: string, product: Product | null, endsOn: string, startsOn: string): string | null {
  if (scope === 'ONE' && !product) return 'Choose the product';
  if (scope === 'ALL' && type === 'FLAT') return 'A discount on everything must be a percentage';
  if (!isMoney(value) || toUnits(value, 2) <= 0n) return 'Enter the discount, e.g. 5';
  if (type === 'PERCENT' && toUnits(value, 2) > 10000n) return 'A percentage can’t be more than 100';
  if (startsOn && endsOn && endsOn < startsOn) return 'The end date is before the start date';
  return null;
}

function useDebounced(value: string, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const describe = (d: CustomerDiscount) => `${discountLabel({ type: d.discountType, value: d.value }, d.product?.unit ?? undefined)} ${d.product ? `on ${d.product.name}` : 'on everything'}`;

/** Owner / manager: the discounts this one customer gets, and adding or removing them. */
export function CustomerDiscountsModal({ customer, onClose }: { customer: CustomerRow; onClose: () => void }) {
  const queryClient = useQueryClient();
  const key = ['customers', customer.id, 'discounts'];
  const { data: discounts, isLoading } = useQuery({ queryKey: key, queryFn: () => customersListApi.discounts(customer.id) });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: key });
    queryClient.invalidateQueries({ queryKey: ['customers'] });
  };

  const [scope, setScope] = useState<Scope>('ALL');
  const [type, setType] = useState<'PERCENT' | 'FLAT'>('PERCENT');
  const [value, setValue] = useState('');
  const [product, setProduct] = useState<Product | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [startsOn, setStartsOn] = useState('');
  const [endsOn, setEndsOn] = useState('');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const productQ = useDebounced(productSearch.trim());
  const { data: matches } = useQuery({
    queryKey: ['products', 'discount-search', productQ],
    queryFn: () => productsApi.list({ q: productQ, limit: 6 }),
    enabled: scope === 'ONE' && !product && productQ.length >= 1,
  });

  const problem = validateCustomerDiscount(scope, type, value.trim(), product, endsOn, startsOn);

  const add = useMutation({
    mutationFn: () => {
      const input: NewCustomerDiscount = { discountType: type, value: value.trim() };
      if (scope === 'ONE' && product) input.productId = product.id;
      if (startsOn) input.startsAt = new Date(`${startsOn}T00:00:00`).toISOString(); // from the start of that local day
      if (endsOn) input.endsAt = new Date(`${endsOn}T23:59:59`).toISOString(); // to the end of that local day
      if (note.trim()) input.note = note.trim();
      return customersListApi.addDiscount(customer.id, input);
    },
    onSuccess: (d) => {
      toast.success(`${customer.name} now gets ${describe(d)}`);
      setValue('');
      setNote('');
      setStartsOn('');
      setEndsOn('');
      setProduct(null);
      setTried(false);
      refresh();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (d: CustomerDiscount) => customersListApi.removeDiscount(customer.id, d.id),
    onSuccess: () => {
      toast.success('Discount removed');
      refresh();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <Modal title={`Discounts for ${customer.name}`} onClose={onClose}>
      <p className="-mt-2 mb-4 text-sm text-ink-soft">
        Only {customer.name} gets these: in the app, and when you bill {customer.name} in New sale. If a product also has a shop offer, {customer.name} gets whichever saves more. Two discounts are never added together.
      </p>

      <div className="divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
        {isLoading && <p className="px-3 py-3 text-sm text-ink-soft">Loading…</p>}
        {discounts?.length === 0 && <p className="px-3 py-3 text-sm text-ink-soft">No discounts yet.</p>}
        {discounts?.map((d) => (
          <div key={d.id} className={`flex items-start justify-between gap-3 px-3 py-3 ${d.isActive ? '' : 'text-ink-soft'}`}>
            <div className="text-sm">
              <div className="font-medium">{describe(d)}</div>
              <div className="text-xs text-ink-soft">
                {d.startsAt ? `from ${new Date(d.startsAt).toLocaleDateString()} ` : ''}
                {d.endsAt ? `until ${new Date(d.endsAt).toLocaleDateString()}` : d.startsAt ? '' : 'no end date'}
                {d.note && ` · ${d.note}`}
              </div>
              {!d.isActive && <Badge tone="neutral">Not in force today</Badge>}
            </div>
            <button
              className="text-sm font-medium text-brick underline underline-offset-2"
              disabled={remove.isPending}
              onClick={() => confirm(`Remove ${describe(d)}?`) && remove.mutate(d)}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {discounts && discounts.length > 0 && (
        <div className="mt-4">
          <PriceCheck customer={{ id: customer.id, name: customer.name, mobile: customer.mobile, hasAccount: customer.hasAccount }} />
        </div>
      )}

      <form
        className="mt-6 flex flex-col gap-4 border-t border-ink/10 pt-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!problem) add.mutate();
        }}
      >
        <h3 className="font-display text-xl font-bold">Give a discount</h3>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="scope" checked={scope === 'ALL'} onChange={() => { setScope('ALL'); setType('PERCENT'); }} />
            On everything
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="scope" checked={scope === 'ONE'} onChange={() => setScope('ONE')} />
            On one product
          </label>
        </div>

        {scope === 'ONE' &&
          (product ? (
            <div className="flex items-center justify-between border border-leaf/30 bg-leaf-tint px-3 py-2 text-sm rounded-panel">
              <span>
                {product.name} <span className="num text-ink-soft">₹{product.sellingPrice} / {product.unit}</span>
              </span>
              <button type="button" className="font-medium underline underline-offset-2" onClick={() => setProduct(null)}>
                Change
              </button>
            </div>
          ) : (
            <div>
              <FormField label="Product" placeholder="Search by name or code" value={productSearch} onChange={(e) => setProductSearch(e.target.value)} name="discount-product" />
              {productQ.length >= 1 && (
                <div className="mt-1 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
                  {matches?.data.length === 0 && <p className="px-3 py-2 text-sm text-ink-soft">No product matches.</p>}
                  {matches?.data.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      className="flex w-full justify-between px-3 py-2 text-left text-sm hover:bg-pen-tint"
                      onClick={() => {
                        setProduct(p);
                        setProductSearch('');
                      }}
                    >
                      <span>{p.name}</span>
                      <span className="num text-ink-soft">₹{p.sellingPrice} / {p.unit}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

        <div className="flex items-end gap-3">
          <Select label="Type" name="discount-type" className="w-32" value={type} onChange={(e) => setType(e.target.value as 'PERCENT' | 'FLAT')}>
            <option value="PERCENT">% off</option>
            {scope === 'ONE' && <option value="FLAT">₹ off per {product?.unit ?? 'unit'}</option>}
          </Select>
          <div className="flex-1">
            <FormField label="Value" name="discount-value" placeholder={type === 'PERCENT' ? '5' : '2'} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
          </div>
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <FormField label="Starts (optional)" type="date" name="discount-starts" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
          </div>
          <div className="flex-1">
            <FormField label="Ends (optional)" type="date" name="discount-ends" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
          </div>
        </div>
        <FormField label="Note for your team (optional)" name="discount-note" placeholder="e.g. regular since 2019" maxLength={150} value={note} onChange={(e) => setNote(e.target.value)} />

        {tried && problem && <p className="text-sm text-brick">{problem}</p>}
        <Button type="submit" loading={add.isPending}>
          Give discount
        </Button>
      </form>
    </Modal>
  );
}
