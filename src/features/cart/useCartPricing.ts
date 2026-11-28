import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useAppSelector } from '../../app/hooks';
import { ordersApi } from '../orders/ordersApi';
import type { QuotedLine } from '../orders/types';
import type { CartLine } from './cartSlice';

export interface PricedLine {
  line: CartLine;
  state: 'loading' | 'ok' | 'unavailable' | 'out_of_stock';
  quoted?: QuotedLine;
  subtotal: string;
  discount: string;
  total: string;
}

const ZERO = '0.00';

/**
 * Asks the server to price the cart (POST /orders/quote) with exactly the rules checkout uses: quantity
 * slabs, the shop's offers and this customer's own discounts. Nothing is worked out here, so the cart can
 * never disagree with the bill. Checkout still sends only ids + quantities and is priced again on the server.
 */
export function useCartPricing() {
  const lines = useAppSelector((s) => s.cart.lines);
  const items = lines.map((l) => ({ productId: l.productId, quantity: l.quantity }));

  const q = useQuery({
    queryKey: ['cart-quote', items],
    queryFn: () => ordersApi.quote({ items }),
    enabled: items.length > 0,
    placeholderData: keepPreviousData, // keep showing the last prices while a changed quantity is re-priced
    staleTime: 15_000,
    retry: 1,
  });

  // Prices still in flight for the cart as it is now (a placeholder from before a change doesn't count).
  const loading = items.length > 0 && (q.isPending || q.isPlaceholderData);

  const priced: PricedLine[] = lines.map((line) => {
    const quoted = q.data?.lines.find((l) => l.productId === line.productId);
    if (!quoted) {
      return { line, state: q.isError ? 'unavailable' : 'loading', subtotal: ZERO, discount: ZERO, total: ZERO };
    }
    if (quoted.problem === 'UNAVAILABLE') return { line, quoted, state: 'unavailable', subtotal: ZERO, discount: ZERO, total: ZERO };
    return {
      line,
      quoted,
      state: quoted.problem === 'INSUFFICIENT_STOCK' ? 'out_of_stock' : 'ok',
      subtotal: quoted.subtotal ?? ZERO,
      discount: quoted.discount ?? ZERO,
      total: quoted.total ?? ZERO,
    };
  });

  const totals = q.data?.totals ?? { subtotal: ZERO, discount: ZERO, total: ZERO };
  const hasProblem = q.isError || priced.some((p) => p.state === 'unavailable' || p.state === 'out_of_stock');
  return { priced, totals, loading, hasProblem, isEmpty: lines.length === 0 };
}
