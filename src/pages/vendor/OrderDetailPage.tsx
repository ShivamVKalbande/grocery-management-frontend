import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MrpSavings } from '../../components/MrpSavings';
import { ProductNames } from '../../components/ProductNames';
import { Link, useLocation, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Badge, OrderStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ordersApi } from '../../features/orders/ordersApi';
import { ALLOWED_TRANSITIONS, STATUS_LABEL, type OrderStatus } from '../../features/orders/types';
import { paymentsApi } from '../../features/payments/paymentsApi';
import { apiErrorMessage } from '../../services/apiClient';
import { OrderAssignment } from './components/OrderAssignment';
import { UpiCheck } from './components/UpiCheck';
import { useAuth } from '../../hooks/useAuth';
import { stepsText } from '../../features/cart/priceNotes';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const justCreated = (useLocation().state as { justCreated?: boolean; paidNow?: boolean } | null)?.justCreated;
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canConfirmUpi = user?.role === 'SHOP_OWNER' || user?.role === 'SHOP_MANAGER';

  const { data: order, isLoading } = useQuery({
    queryKey: ['orders', orderId],
    queryFn: () => ordersApi.getOne(orderId),
    enabled: Number.isInteger(orderId),
    refetchOnWindowFocus: true, // someone else may have moved it on (accepted, reassigned) meanwhile
  });

  const statusMutation = useMutation({
    mutationFn: (status: OrderStatus) => ordersApi.updateStatus(orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Order updated');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const cashPaidMutation = useMutation({
    mutationFn: () => paymentsApi.markCashPaid(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders', orderId] });
      toast.success('Marked as paid — invoice generated');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  if (isLoading) return <p className="text-ink-soft">Loading…</p>;
  if (!order) return <p className="text-ink-soft">Order not found.</p>;

  const nextSteps = ALLOWED_TRANSITIONS[order.status];
  const upiWaiting = order.payment?.method === 'ONLINE' && order.payment.channel === 'UPI' && order.payment.status === 'PENDING' && order.status !== 'CANCELLED';
  const cashButton =
    order.payment?.status === 'PENDING' && order.status !== 'CANCELLED' && (order.payment.method === 'CASH' || (upiWaiting && !order.payment.customerPaidAt));

  return (
    <div className="max-w-2xl">
      <Link to="/vendor/orders" className="text-sm link">
        ← All orders
      </Link>

      {justCreated && (
        <div className="mt-3 border border-leaf/40 bg-leaf-tint px-4 py-3 text-sm rounded-panel">
          <strong className="font-medium">Saved.</strong> {order.payment?.status === 'PAID' ? 'The sale is complete — you can print the bill below.' : 'It is now in your orders; move it along as usual.'}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        <h1 className="font-display text-4xl font-bold">{order.orderNumber}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      {order.customer && (
        <p className="mt-1 text-sm">
          For <span className="font-medium">{order.customer.name}</span>
          {order.customer.mobile && (
            <>
              {' '}· <span className="num">{order.customer.mobile}</span>
            </>
          )}
        </p>
      )}
      <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
        Placed {new Date(order.createdAt).toLocaleString()}
        {order.payment && (
          <>
            · {order.payment.method === 'CASH' ? 'Cash' : order.payment.channel === 'UPI' ? 'UPI' : 'Online'}
            <Badge tone={order.payment.status === 'PAID' ? 'leaf' : order.payment.status === 'FAILED' ? 'brick' : 'turmeric'}>{order.payment.status}</Badge>
          </>
        )}
      </p>

      <OrderAssignment order={order} />

      <div className="mt-6 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Product</th>
              <th className="px-4 py-2 font-medium">Qty</th>
              <th className="px-4 py-2 font-medium">Unit price</th>
              <th className="px-4 py-2 font-medium">Discount</th>
              <th className="px-4 py-2 font-medium">Line total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {order.items.map((item) => (
              <tr key={item.productId}>
                <td className="px-4 py-2">
                  <ProductNames className="" name={item.productName} nameMr={item.productNameMr} nameHi={item.productNameHi} />
                </td>
                <td className="px-4 py-2 num">{item.quantity}</td>
                <td className="px-4 py-2 num">
                  {item.priceSteps ? stepsText(item.priceSteps) : `₹${item.unitPrice}`}
                </td>
                <td className="px-4 py-2 num">₹{item.discount}</td>
                <td className="px-4 py-2 num">₹{item.lineTotal}</td>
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
          <span>Grand total</span>
          <span className="num">₹{order.grandTotal}</span>
        </div>
        <MrpSavings amount={order.mrpSavings} past />
      </div>

      {upiWaiting && <UpiCheck order={order} canConfirm={canConfirmUpi} />}

      <div className="mt-8 flex flex-wrap gap-3">
        {order.payment?.status === 'PAID' && (
          <>
            <Link to={`/vendor/orders/${order.id}/receipt`} className="inline-flex items-center bg-pen px-5 py-2.5 font-medium text-paper hover:bg-pen-deep rounded-panel">
              Print bill
            </Link>
            <Link to={`/vendor/orders/${order.id}/invoice`} className="inline-flex items-center border border-ink/30 px-5 py-2.5 font-medium hover:border-ink rounded-panel">
              View bill
            </Link>
          </>
        )}
        {nextSteps.map((next) => (
          <Button
            key={next}
            variant={next === 'CANCELLED' ? 'outline' : 'pen'}
            className={next === 'CANCELLED' ? 'border-brick text-brick hover:border-brick' : ''}
            loading={statusMutation.isPending}
            onClick={() => {
              if (next === 'CANCELLED' && !confirm('Cancel this order and restock its items?')) return;
              statusMutation.mutate(next);
            }}
          >
            {STATUS_LABEL[next]}
          </Button>
        ))}

        {cashButton && (
          <Button
            variant={upiWaiting ? 'outline' : 'leaf'}
            loading={cashPaidMutation.isPending}
            onClick={() => (!upiWaiting || confirm('The customer paid in cash instead of UPI?')) && cashPaidMutation.mutate()}
          >
            {upiWaiting ? 'Paid in cash instead' : 'Mark cash payment received'}
          </Button>
        )}
      </div>
    </div>
  );
}
