import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { discountLabel } from '../features/cart/priceNotes';
import { customersListApi, type CustomerChoice } from '../features/customers/customersApi';
import { ordersApi } from '../features/orders/ordersApi';
import type { QuotedLine } from '../features/orders/types';
import { productsApi } from '../features/products/productsApi';
import type { Product } from '../features/products/types';
import { isValidQuantity } from '../utils/money';

const trimQty = (q: string) => q.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * The price, explained step by step in plain words, exactly as the server will charge it:
 * "10 KG × ₹35.60 = ₹356.00 · Rahul's own discount, 5% off: −₹17.80 · Rahul pays ₹338.20".
 * Fix the product (on the product's page) or the customer (on the customer's discounts), and pick the rest.
 */
export function explainLine(l: QuotedLine, who: string, unit: string) {
  const steps: string[] = [];
  const qty = `${trimQty(l.quantity)} ${unit}`;
  if (l.tierMinQuantity && l.listPrice !== l.unitPrice) {
    steps.push(`Buying ${trimQty(l.tierMinQuantity)} ${unit} or more, the price is ₹${l.unitPrice} per ${unit} (normally ₹${l.listPrice}).`);
  } else {
    steps.push(`The price is ₹${l.unitPrice} per ${unit}.`);
  }
  steps.push(`${qty} × ₹${l.unitPrice} = ₹${l.subtotal}.`);
  if (l.appliedDiscount) {
    const whose = l.appliedDiscount.source === 'CUSTOMER' ? `${who}'s own discount` : 'The shop offer';
    steps.push(`${whose}, ${discountLabel(l.appliedDiscount, unit)}: ₹${l.discountPerUnit} less per ${unit}, so −₹${l.discount}.`);
    const others = (l.options ?? []).filter((o) => o.id !== l.appliedDiscount!.id || o.source !== l.appliedDiscount!.source);
    for (const o of others) {
      const name = o.source === 'CUSTOMER' ? `${who}'s other discount` : 'The shop offer';
      steps.push(`${name} (${discountLabel(o, unit)}) would save only ₹${o.perUnit} per ${unit}, so it isn't used. Only one discount is ever used: the biggest.`);
    }
  } else {
    steps.push('No discount applies.');
  }
  return { steps, pays: l.total ?? '0.00' };
}

export function PriceCheck({ product: fixedProduct, customer: fixedCustomer }: { product?: Product; customer?: CustomerChoice }) {
  const [customer, setCustomer] = useState<CustomerChoice | null>(fixedCustomer ?? null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [product, setProduct] = useState<Product | null>(fixedProduct ?? null);
  const [productSearch, setProductSearch] = useState('');
  const [quantity, setQuantity] = useState(fixedProduct?.priceTiers?.[0] ? trimQty(fixedProduct.priceTiers[0].minQuantity) : '1');

  const cq = useDebounced(customerSearch.trim());
  const pq = useDebounced(productSearch.trim());
  const { data: customers } = useQuery({ queryKey: ['customers', 'lookup', cq], queryFn: () => customersListApi.lookup(cq), enabled: !fixedCustomer && !customer && cq.length >= 2 });
  const { data: products } = useQuery({ queryKey: ['products', 'price-check', pq], queryFn: () => productsApi.list({ q: pq, limit: 6 }), enabled: !fixedProduct && !product && pq.length >= 1 });

  const qty = useDebounced(quantity.trim());
  const ready = !!product && isValidQuantity(qty) && Number(qty) > 0;
  const { data: quote, isFetching } = useQuery({
    queryKey: ['price-check', product?.id, customer?.id ?? null, qty],
    queryFn: () => ordersApi.quote({ customerId: customer?.id, items: [{ productId: product!.id, quantity: qty }] }),
    enabled: ready,
    placeholderData: keepPreviousData,
  });
  const line = quote?.lines[0];
  const who = customer?.name ?? 'A customer with no discount of their own';
  const explained = line && line.unitPrice && product ? explainLine(line, customer?.name ?? 'This customer', product.unit) : null;

  return (
    <div className="border border-leaf/30 bg-leaf-tint/40 p-4 rounded-panel">
      <h3 className="font-display text-xl font-bold">What will a customer pay?</h3>
      <p className="mt-1 text-sm text-ink-soft">Try any customer and quantity. This is worked out exactly as the bill will be.</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {!fixedProduct && (
          <div className="sm:col-span-3">
            {product ? (
              <p className="text-sm">
                Product: <span className="font-medium">{product.name}</span>{' '}
                <button type="button" className="ml-2 font-medium underline underline-offset-2" onClick={() => setProduct(null)}>
                  Change
                </button>
              </p>
            ) : (
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-ink-soft">Product</span>
                <input aria-label="Price check product" value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder="Search a product" className="field field-sm" />
                {products?.data.map((p) => (
                  <button key={p.id} type="button" className="text-left underline-offset-2 hover:underline" onClick={() => { setProduct(p); setProductSearch(''); }}>
                    {p.name}
                  </button>
                ))}
              </label>
            )}
          </div>
        )}

        {!fixedCustomer && (
          <div className="sm:col-span-2">
            {customer ? (
              <p className="text-sm">
                Customer: <span className="font-medium">{customer.name}</span>{' '}
                <button type="button" className="ml-2 font-medium underline underline-offset-2" onClick={() => setCustomer(null)}>
                  Change
                </button>
              </p>
            ) : (
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-ink-soft">Customer (leave empty for anyone)</span>
                <input aria-label="Price check customer" value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} placeholder="Name or mobile" className="field field-sm" />
                {customers?.map((c) => (
                  <button key={c.id} type="button" className="text-left underline-offset-2 hover:underline" onClick={() => { setCustomer(c); setCustomerSearch(''); }}>
                    {c.name} {c.mobile && <span className="num text-ink-soft">{c.mobile}</span>}
                  </button>
                ))}
              </label>
            )}
          </div>
        )}

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-ink-soft">Quantity{product ? ` (${product.unit})` : ''}</span>
          <input aria-label="Price check quantity" inputMode="decimal" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="field field-sm num w-28" />
        </label>
      </div>

      {!ready && product && <p className="mt-3 text-sm text-brick">Enter a quantity, e.g. 1 or 0.5</p>}
      {explained && (
        <div className={`mt-4 text-sm ${isFetching ? 'opacity-60' : ''}`} aria-live="polite">
          <ol className="list-decimal space-y-1 pl-5">
            {explained.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mt-3 text-base">
            {who} pays <span className="num font-medium">₹{explained.pays}</span>
          </p>
          {line?.problem === 'INSUFFICIENT_STOCK' && <p className="mt-1 text-sm text-brick">Only {line.available} {product?.unit} in stock right now.</p>}
        </div>
      )}
      {line?.problem === 'UNAVAILABLE' && <p className="mt-3 text-sm text-brick">This product isn’t on sale right now (inactive or hidden from customers).</p>}
    </div>
  );
}
