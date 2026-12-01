import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import type { OrderDetail } from '../../../features/orders/types';
import { paymentsApi } from '../../../features/payments/paymentsApi';
import { apiErrorMessage } from '../../../services/apiClient';

/**
 * On a UPI order: what the customer said, and (for the owner or a manager) Payment received / Not received.
 * Confirm only after seeing the money in the shop's own UPI app: the customer's screen proves nothing.
 */
export function UpiCheck({ order, canConfirm }: { order: OrderDetail; canConfirm: boolean }) {
  const queryClient = useQueryClient();
  const p = order.payment!;
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['payments', 'upi-waiting'] });
  };

  const confirmPaid = useMutation({
    mutationFn: () => paymentsApi.confirmUpi(order.id),
    onSuccess: () => {
      refresh();
      toast.success('Payment received. Bill ready.');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
  const notReceived = useMutation({
    mutationFn: () => paymentsApi.upiNotReceived(order.id),
    onSuccess: () => {
      refresh();
      toast.success('The customer has been told to check their payment');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <section className="mt-6 border border-turmeric/60 bg-turmeric-tint p-4 rounded-panel" aria-label="UPI payment">
      <h2 className="font-semibold">UPI payment of <span className="num">₹{order.grandTotal}</span></h2>
      {p.customerPaidAt ? (
        <p className="mt-1 text-sm">
          The customer says they paid on {new Date(p.customerPaidAt).toLocaleString()}
          {p.customerRef ? (
            <>
              {' '}
              · UPI ref <span className="num font-medium">{p.customerRef}</span>
            </>
          ) : null}
          . Check your UPI app for <span className="num">₹{order.grandTotal}</span> with the note “Order {order.orderNumber}”.
        </p>
      ) : (
        <p className="mt-1 text-sm text-ink-soft">The customer hasn’t paid yet. If they pay cash when collecting, use “Paid in cash instead”.</p>
      )}

      {canConfirm ? (
        <div className="mt-3 flex flex-wrap gap-3">
          <Button
            variant="leaf"
            loading={confirmPaid.isPending}
            onClick={() => confirm(`Is ₹${order.grandTotal} for ${order.orderNumber} in your UPI app?`) && confirmPaid.mutate()}
          >
            Payment received
          </Button>
          {p.customerPaidAt && (
            <Button variant="outline" loading={notReceived.isPending} onClick={() => confirm('Tell the customer the money hasn’t arrived?') && notReceived.mutate()}>
              Not received
            </Button>
          )}
        </div>
      ) : (
        <p className="mt-2 text-xs text-ink-soft">The owner or a manager confirms UPI payments.</p>
      )}
    </section>
  );
}

/** Owner / manager: UPI payments waiting for a check, the ones the customer says they paid first. */
export function UpiToCheckList() {
  const { data } = useQuery({ queryKey: ['payments', 'upi-waiting'], queryFn: paymentsApi.upiWaiting, refetchInterval: 30_000, refetchOnWindowFocus: true });
  const toCheck = (data ?? []).filter((w) => w.customerPaidAt);
  if (toCheck.length === 0) return null;

  return (
    <section className="mt-6 border border-turmeric/60 bg-turmeric-tint p-4 rounded-panel" aria-label="UPI payments to check">
      <h2 className="font-semibold">
        UPI payments to check <span className="num">({toCheck.length})</span>
      </h2>
      <p className="text-sm text-ink-soft">Customers say they paid these. Look for each one in your UPI app, then open the order to confirm.</p>
      <ul className="mt-2 divide-y divide-ink/10">
        {toCheck.map((w) => (
          <li key={w.orderId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <Link to={`/vendor/orders/${w.orderId}`} className="link num font-medium">
              {w.orderNumber}
            </Link>
            <span>{w.customer.name ?? 'Customer'}</span>
            <span className="num">₹{w.amount}</span>
            <span className="num text-ink-soft">{w.customerRef ? `ref ${w.customerRef}` : 'no ref'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
