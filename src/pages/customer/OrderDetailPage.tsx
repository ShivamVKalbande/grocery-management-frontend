import { statusText } from '../../utils/statusText';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MrpSavings } from '../../components/MrpSavings';
import { ProductNames } from '../../components/ProductNames';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { Badge, OrderStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { addToCart } from '../../features/cart/cartSlice';
import { lookupProducts, planReorder } from '../../features/cart/reorder';
import { ordersApi } from '../../features/orders/ordersApi';
import { ORDER_STATUS_FLOW } from '../../features/orders/types';
import { openGatewayCheckout } from '../../features/payments/gatewayCheckout';
import { paymentsApi } from '../../features/payments/paymentsApi';
import { apiErrorMessage } from '../../services/apiClient';
import { stepsText } from '../../features/cart/priceNotes';
import { UpiPayPanel } from './components/UpiPayPanel';

export default function CustomerOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const justPlaced = (useLocation().state as { justPlaced?: boolean } | null)?.justPlaced;
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { data: order, isLoading } = useQuery({
    queryKey: ['orders', orderId],
    queryFn: () => ordersApi.getOne(orderId),
    enabled: Number.isInteger(orderId),
    // While an online payment is in flight, keep checking: the server marks it paid only when the gateway's webhook lands.
    // UPI: the shop confirms by hand, so a slower check is enough.
    refetchInterval: (q) => {
      const p = q.state.data?.payment;
      if (p?.method !== 'ONLINE' || p.status !== 'PENDING' || q.state.data?.status === 'CANCELLED') return false;
      return p.channel === 'UPI' ? 15_000 : 5000;
    },
  });

  const cancel = useMutation({
    mutationFn: () => ordersApi.updateStatus(orderId, 'CANCELLED'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Order cancelled');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const payOnline = useMutation({
    mutationFn: async () => {
      const gatewayOrder = await paymentsApi.initiateOnline(orderId);
      return openGatewayCheckout(gatewayOrder);
    },
    onSuccess: ({ opened }) => {
      if (!opened) toast.error('Online payment isn’t connected yet. Please ask the shop how to pay.', { duration: 6000 });
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  // "Order again": puts the same products and quantities in the cart at today's prices. Nothing is ordered until checkout.
  const reorder = useMutation({
    mutationFn: async () => {
      const items = order?.items ?? [];
      return planReorder(items, await lookupProducts(items.map((i) => i.productId)));
    },
    onSuccess: ({ add, skipped }) => {
      add.forEach((line) => dispatch(addToCart(line)));
      if (skipped.length) {
        const names = skipped.map((s) => `${s.name} (${s.reason === 'out_of_stock' ? 'out of stock' : 'no longer sold'})`).join(', ');
        toast(add.length ? `Added to your cart. Not available right now: ${names}.` : `None of these can be bought right now: ${names}.`, { duration: 8000 });
      } else {
        toast.success('Added to your cart at today’s prices');
      }
      if (add.length) navigate('/app/cart');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  if (isLoading) return <p className="text-ink-soft">Loading…</p>;
  if (!order) return <p className="text-ink-soft">Order not found.</p>;

  const currentStep = ORDER_STATUS_FLOW.indexOf(order.status);
  const paid = order.payment?.status === 'PAID';
  const upi = order.payment?.method === 'ONLINE' && order.payment.channel === 'UPI';
  const saidPaid = !!order.payment?.customerPaidAt;

  return (
    <div className="max-w-2xl">
      <Link to="/app/orders" className="text-sm font-medium text-turmeric-deep underline underline-offset-2">
        ← My orders
      </Link>

      {justPlaced && (
        <div className="mt-4 border border-leaf/40 bg-leaf-tint px-4 py-3 text-sm rounded-panel">
          <strong className="font-medium">Order placed.</strong> The shop will confirm it shortly — you'll see updates here and under “Updates”.
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <h1 className="num font-display text-4xl font-bold">{order.orderNumber}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-ink-soft">Placed {new Date(order.createdAt).toLocaleString()} · Collect from the shop</p>

      {order.status !== 'CANCELLED' && (
        <ol className="mt-6 grid grid-cols-5 gap-1 text-center text-xs">
          {ORDER_STATUS_FLOW.map((step, i) => (
            <li key={step} className={`relative pt-3 before:absolute before:inset-x-0 before:top-0 before:h-1.5 before:rounded-full ${i <= currentStep ? 'font-semibold text-ink before:bg-turmeric' : 'text-ink-soft before:bg-ink/10'}`}>
              {statusText(step)}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-6 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Item</th>
              <th className="px-4 py-2 font-medium">Qty</th>
              <th className="px-4 py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {order.items.map((item) => (
              <tr key={item.productId}>
                <td className="px-4 py-2">
                  <ProductNames className="" name={item.productName} nameMr={item.productNameMr} nameHi={item.productNameHi} />
                </td>
                <td className="num px-4 py-2">
                  {item.quantity}
                  {item.priceSteps && <div className="text-xs text-ink-soft">{stepsText(item.priceSteps)}</div>}
                </td>
                <td className="num px-4 py-2 text-right">₹{item.lineTotal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 ml-auto w-56 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-ink-soft">Subtotal</span>
          <span className="num">₹{order.subtotal}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-soft">Discount</span>
          <span className="num">−₹{order.discountTotal}</span>
        </div>
        <div className="flex justify-between border-t border-ink/15 pt-1 font-medium">
          <span>Total</span>
          <span className="num">₹{order.grandTotal}</span>
        </div>
        <MrpSavings amount={order.mrpSavings} past />
      </div>

      {order.payment && (
        <p className="mt-6 flex items-center gap-2 text-sm">
          Payment: {order.payment.method === 'CASH' ? 'Cash at the shop' : upi ? 'UPI to the shop' : 'Online'}
          <Badge tone={paid ? 'leaf' : order.payment.status === 'FAILED' ? 'brick' : 'turmeric'}>
            {paid ? 'PAID' : upi && saidPaid ? 'CHECKING' : order.payment.status}
          </Badge>
        </p>
      )}

      {upi && !paid && order.status !== 'CANCELLED' && <UpiPayPanel orderId={order.id} customerPaidAt={order.payment?.customerPaidAt} />}
      {upi && paid && order.status === 'CANCELLED' && (
        <p className="mt-3 text-sm text-ink-soft">This order was cancelled after you paid. The shop will send your money back by UPI.</p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {order.payment?.method === 'ONLINE' && !upi && !paid && order.status !== 'CANCELLED' && (
          <Button variant="turmeric" loading={payOnline.isPending} onClick={() => payOnline.mutate()}>
            Pay online
          </Button>
        )}
        {paid && (
          <Link to={`/app/orders/${order.id}/invoice`} className="inline-flex items-center border border-ink/30 px-5 py-2.5 font-medium hover:border-ink rounded-panel">
            View invoice
          </Link>
        )}
        {order.items.length > 0 && (
          <Button variant="turmeric" loading={reorder.isPending} onClick={() => reorder.mutate()}>
            Order again
          </Button>
        )}
        {order.status === 'PLACED' && !(upi && saidPaid) && (
          <Button
            variant="outline"
            className="border-brick text-brick hover:border-brick"
            loading={cancel.isPending}
            onClick={() => confirm('Cancel this order?') && cancel.mutate()}
          >
            Cancel order
          </Button>
        )}
      </div>
      {order.status === 'PLACED' && upi && saidPaid && !paid && (
        <p className="mt-3 text-sm text-ink-soft">You’ve paid for this order, so to cancel it please ask the shop — they’ll return your money.</p>
      )}
      {order.status === 'ACCEPTED' && <p className="mt-3 text-sm text-ink-soft">The shop has accepted this order — to cancel now, please contact the shop directly.</p>}
    </div>
  );
}
