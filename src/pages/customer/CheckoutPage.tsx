import { useMutation, useQuery } from '@tanstack/react-query';
import { MrpSavings } from '../../components/MrpSavings';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { Button } from '../../components/ui/Button';
import { clearCart } from '../../features/cart/cartSlice';
import { useCartPricing } from '../../features/cart/useCartPricing';
import { ordersApi } from '../../features/orders/ordersApi';
import { shopsApi } from '../../features/shops/shopsApi';
import { ProductNames } from '../../components/ProductNames';
import { apiErrorMessage } from '../../services/apiClient';


export default function CheckoutPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const lines = useAppSelector((s) => s.cart.lines);
  const { priced, totals, loading, hasProblem, isEmpty } = useCartPricing();
  const [method, setMethod] = useState<'CASH' | 'ONLINE'>('CASH');
  // The shop decides whether online payment is offered (its own UPI ID); the server refuses it otherwise.
  const { data: shop } = useQuery({ queryKey: ['shops', 'me'], queryFn: shopsApi.getMine, staleTime: 5 * 60_000 });
  const online = shop?.onlinePayment ?? null;
  // Set before the cart is cleared: clearing re-renders this page before the mutation reports success, and
  // without this the "empty cart" redirect below would win and send the customer to an empty cart, not their order.
  const [placed, setPlaced] = useState(false);

  const placeOrder = useMutation({
    // Only ids + quantities are sent. Prices and discounts are never client-supplied.
    mutationFn: () => ordersApi.checkout({ items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })), paymentMethod: method }),
    onSuccess: (order) => {
      setPlaced(true);
      dispatch(clearCart());
      toast.success(`Order ${order.orderNumber} placed`);
      navigate(`/app/orders/${order.id}`, { replace: true, state: { justPlaced: true } });
    },
    onError: (err) => toast.error(apiErrorMessage(err), { duration: 6000 }),
  });

  if (isEmpty && !placed && !placeOrder.isSuccess) return <Navigate to="/app/cart" replace />;

  return (
    <div className="max-w-xl">
      <Link to="/app/cart" className="text-sm font-medium text-turmeric-deep underline underline-offset-2">
        ← Back to cart
      </Link>
      <h1 className="mt-3 font-display text-4xl font-bold">Checkout</h1>
      <p className="mt-1 text-ink-soft">You collect your order from the shop — no delivery.</p>

      <div className="mt-6 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
        {priced.map(({ line, quoted, total, state }) => (
          <div key={line.productId} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="min-w-0">
              <ProductNames as="span" className="" name={quoted?.name ?? line.name} nameMr={quoted?.nameMr} nameHi={quoted?.nameHi} />
              <span className="num text-ink-soft">× {line.quantity} {line.unit}</span>
            </span>
            <span className="num">{state === 'ok' ? `₹${total}` : '—'}</span>
          </div>
        ))}
        <div className="flex items-center justify-between bg-paper-dim px-4 py-3 font-medium">
          <span>Estimated total</span>
          <span className="num">₹{totals.total}</span>
        </div>
        <div className="px-4 pb-3 empty:hidden">
          <MrpSavings amount={totals.mrpSavings} />
        </div>
      </div>

      <fieldset className="mt-8">
        <legend className="mb-2 text-sm font-medium text-ink-soft">Payment method</legend>
        <div className="flex flex-col gap-2">
          {(
            [
              ['CASH', 'Cash', 'Pay at the shop when you collect.'],
              ...(online === 'UPI'
                ? ([['ONLINE', 'UPI', 'Pay with GPay, PhonePe, Paytm or any UPI app, straight to the shop, after placing the order.']] as const)
                : online === 'GATEWAY'
                  ? ([['ONLINE', 'Online', 'Pay by UPI/card after placing the order.']] as const)
                  : []),
            ] as const
          ).map(([value, label, hint]) => (
            <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-panel border px-4 py-3 ${method === value ? 'border-ink bg-turmeric-tint' : 'border-ink/20 hover:border-ink/50'}`}>
              <input type="radio" name="payment" className="mt-1" checked={method === value} onChange={() => setMethod(value)} />
              <span>
                <span className="block font-medium">{label}</span>
                <span className="text-sm text-ink-soft">{hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Button variant="turmeric" className="mt-8 w-full" disabled={loading || hasProblem} loading={placeOrder.isPending} onClick={() => placeOrder.mutate()}>
        Place order
      </Button>
      {hasProblem && <p className="mt-2 text-sm text-brick">Some items are unavailable — go back to your cart to remove them.</p>}
    </div>
  );
}
