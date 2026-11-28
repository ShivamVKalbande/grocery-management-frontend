import { VoiceSearchButton } from '../../features/voice/VoiceSearchButton';
import { formatQty } from '../../utils/quantity';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { ProductNames } from '../../components/ProductNames';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { QuantityStepper } from '../../components/ui/QuantityStepper';
import { customersListApi, type CustomerChoice } from '../../features/customers/customersApi';
import { ordersApi } from '../../features/orders/ordersApi';
import { productsApi } from '../../features/products/productsApi';
import type { Product } from '../../features/products/types';
import { apiErrorMessage } from '../../services/apiClient';
import { describeQuotedLine } from '../../features/cart/priceNotes';
import { stepQuantity } from '../../utils/money';
import { AddCustomerModal } from './components/AddCustomerModal';

interface Line {
  product: Product;
  quantity: string;
}

function useDebounced(value: string, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Shop staff entering a sale or order for a customer — at the counter, or for someone without a phone.
 * Only product ids and quantities go to the server, which prices everything itself. The bill shown here is
 * the server's own quote for this customer (quantity slabs, offers and their personal discount included).
 */
export default function SalePage() {
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerChoice | null>(null); // null = anonymous walk-in
  const [changingCustomer, setChangingCustomer] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [paidNow, setPaidNow] = useState(true);

  const customerQ = useDebounced(customerSearch.trim());
  const productQ = useDebounced(productSearch.trim());

  const { data: customerMatches } = useQuery({ queryKey: ['customers', 'lookup', customerQ], queryFn: () => customersListApi.lookup(customerQ), enabled: customerQ.length >= 2 });
  const { data: productMatches } = useQuery({ queryKey: ['products', 'sale-search', productQ], queryFn: () => productsApi.list({ q: productQ, status: 'ACTIVE', limit: 8 }), enabled: productQ.length >= 1 });

  const addProduct = (product: Product) => {
    setLines((ls) => {
      const existing = ls.find((l) => l.product.id === product.id);
      if (!existing) return [...ls, { product, quantity: '1' }];
      return ls.map((l) => (l.product.id === product.id ? { ...l, quantity: stepQuantity(l.quantity, '1', 1) ?? l.quantity } : l));
    });
    setProductSearch('');
  };
  const setQuantity = (id: number, quantity: string) => setLines((ls) => ls.map((l) => (l.product.id === id ? { ...l, quantity } : l)));
  const removeLine = (id: number) => setLines((ls) => ls.filter((l) => l.product.id !== id));

  const items = lines.map((l) => ({ productId: l.product.id, quantity: l.quantity }));
  const quote = useQuery({
    queryKey: ['sale-quote', customer?.id ?? null, items],
    queryFn: () => ordersApi.quote({ customerId: customer?.id, items }),
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
  });
  const quoting = items.length > 0 && (quote.isPending || quote.isPlaceholderData);
  const quotedFor = (id: number) => quote.data?.lines.find((q) => q.productId === id);
  const totals = quote.data?.totals ?? { subtotal: '0.00', discount: '0.00', total: '0.00' };
  const blocked = quote.data ? !quote.data.canOrder : false;

  const submit = useMutation({
    mutationFn: () => ordersApi.createCounterSale({ customerId: customer?.id, items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })), paidNow }),
    onSuccess: (order) => {
      toast.success(paidNow ? `Sale ${order.orderNumber} completed` : `Order ${order.orderNumber} placed`);
      navigate(`/vendor/orders/${order.id}`, { state: { justCreated: true, paidNow } });
    },
    onError: (err) => toast.error(apiErrorMessage(err), { duration: 6000 }),
  });

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-bold">New sale</h1>
      <p className="mt-2 text-ink-soft">Enter an order for a customer at the counter, or one who has no phone.</p>

      {/* Who is it for */}
      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold">Who is it for?</h2>
        {!changingCustomer ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="rounded-control border border-pen/30 bg-pen-tint px-4 py-2 font-medium">
              {customer ? customer.name : 'Walk-in customer (no details)'}
              {customer?.mobile && <span className="num ml-2 font-normal text-ink-soft">{customer.mobile}</span>}
            </span>
            <button className="text-sm link" onClick={() => setChangingCustomer(true)}>
              Choose a customer
            </button>
            {customer && (
              <button className="text-sm font-medium text-ink-soft underline underline-offset-2" onClick={() => setCustomer(null)}>
                Use walk-in instead
              </button>
            )}
          </div>
        ) : (
          <div className="mt-3">
            <label htmlFor="customer-search" className="text-sm font-medium text-ink-soft">
              Search by name or mobile
            </label>
            <input id="customer-search" autoFocus value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} className="field mt-1 w-full max-w-sm" />
            <div className="mt-2 max-w-sm divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
              {customerMatches?.map((c) => (
                <button
                  key={c.id}
                  className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-pen-tint"
                  onClick={() => {
                    setCustomer(c);
                    setChangingCustomer(false);
                    setCustomerSearch('');
                  }}
                >
                  <span>{c.name}</span>
                  <span className="num text-sm text-ink-soft">{c.mobile ?? ''}</span>
                </button>
              ))}
              {customerQ.length >= 2 && customerMatches?.length === 0 && <p className="px-3 py-2 text-sm text-ink-soft">No one matches.</p>}
              {customerQ.length < 2 && <p className="px-3 py-2 text-sm text-ink-soft">Type at least 2 letters or digits.</p>}
            </div>
            <div className="mt-2 flex gap-4 text-sm">
              <button className="link" onClick={() => setAddingCustomer(true)}>
                Add a new customer
              </button>
              <button className="text-ink-soft underline underline-offset-2" onClick={() => setChangingCustomer(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Products */}
      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold">Products</h2>
        <label htmlFor="product-search" className="sr-only">
          Search products
        </label>
        <div className="mt-3 flex gap-2">
          <input
            id="product-search"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            placeholder="Name or code"
            className="field field-lg min-w-0 flex-1"
          />
          {/* Hands busy at the counter: say the product instead of typing it. */}
          <VoiceSearchButton onTerm={setProductSearch} />
        </div>
        {productQ.length >= 1 && (
          <div className="mt-2 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
            {productMatches?.data.length === 0 && <p className="px-3 py-2 text-sm text-ink-soft">No product matches.</p>}
            {productMatches?.data.map((p) => {
              const inStock = Number(p.currentStock) > 0;
              return (
                <div key={p.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <div>
                    <ProductNames name={p.name} size={p.sizeLabel} nameMr={p.nameMr} nameHi={p.nameHi} />
                    <div className="text-sm text-ink-soft">
                      <span className="num">₹{p.effectivePrice}</span> / {p.unit} · {inStock ? <span className="num">{formatQty(p.currentStock, p.unit)} in stock</span> : <Badge tone="brick">Out of stock</Badge>}
                    </div>
                  </div>
                  <Button variant="pen" className="px-4 py-1.5 text-sm" disabled={!inStock} onClick={() => addProduct(p)}>
                    Add
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* The bill */}
      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold">Bill</h2>
        {lines.length === 0 ? (
          <p className="mt-3 text-ink-soft">Nothing added yet.</p>
        ) : (
          <>
            <div className="mt-3 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
              {lines.map((l) => {
                const q = quotedFor(l.product.id);
                const { perUnit, notes } = q ? describeQuotedLine(q, `${customer?.name ?? 'Customer'}'s discount`) : { perUnit: '', notes: [] };
                return (
                <div key={l.product.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-40">
                    <ProductNames name={l.product.name} size={l.product.sizeLabel} nameMr={l.product.nameMr} nameHi={l.product.nameHi} />
                    <div className="num text-sm text-ink-soft">
                      {perUnit ? `₹${perUnit}` : '…'} / {l.product.unit}
                    </div>
                    {notes.map((n) => (
                      <div key={n} className="text-xs text-leaf-deep">
                        {n}
                      </div>
                    ))}
                    {q?.problem === 'INSUFFICIENT_STOCK' && <Badge tone="brick">Only {q.available} in stock</Badge>}
                    {q?.problem === 'UNAVAILABLE' && <Badge tone="brick">No longer sold</Badge>}
                  </div>
                  <QuantityStepper value={l.quantity} unit={l.product.unit} onChange={(q) => setQuantity(l.product.id, q)} onRemove={() => removeLine(l.product.id)} />
                  <div className="w-24 text-right">
                    <div className="num font-medium">{q?.total ? `₹${q.total}` : '…'}</div>
                    {q?.discount && Number(q.discount) > 0 && <div className="num text-xs text-ink-soft line-through">₹{q.subtotal}</div>}
                    <button className="text-sm font-medium text-brick underline underline-offset-2" onClick={() => removeLine(l.product.id)}>
                      Remove
                    </button>
                  </div>
                </div>
                );
              })}
            </div>

            <div className="mt-4 ml-auto w-64 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-soft">Subtotal</span>
                <span className="num">₹{totals.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">Discount</span>
                <span className="num">−₹{totals.discount}</span>
              </div>
              <div className="flex justify-between border-t border-ink/15 pt-1 text-base font-medium">
                <span>Estimated total</span>
                <span className="num">₹{totals.total}</span>
              </div>
            </div>

            <label className="mt-6 flex cursor-pointer items-start gap-3 border border-ink/20 px-4 py-3 rounded-panel">
              <input type="checkbox" className="mt-1" checked={paidNow} onChange={(e) => setPaidNow(e.target.checked)} />
              <span>
                <span className="block font-medium">Paying cash and taking the goods now</span>
                <span className="text-sm text-ink-soft">
                  {paidNow
                    ? 'The sale is completed straight away, cash is recorded as received and a bill is created. This can’t be undone from the app.'
                    : 'Placed as a normal order: you move it through accepted, preparing and ready, and mark the cash received when it’s collected.'}
                </span>
              </span>
            </label>

            {blocked && <p className="mt-4 text-sm text-brick">Lower or remove the items marked above to continue.</p>}
            <Button variant="pen" className="mt-4 w-full sm:w-auto" disabled={quoting || blocked} loading={submit.isPending} onClick={() => submit.mutate()}>
              {paidNow ? 'Complete sale' : 'Place order'}
            </Button>
          </>
        )}
      </section>

      {addingCustomer && (
        <AddCustomerModal
          onClose={() => setAddingCustomer(false)}
          onAdded={(c) => {
            setCustomer(c);
            setChangingCustomer(false);
          }}
        />
      )}
    </div>
  );
}
