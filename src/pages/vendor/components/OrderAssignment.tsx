import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import { ordersApi } from '../../../features/orders/ordersApi';
import type { OrderDetail } from '../../../features/orders/types';
import { useAuth } from '../../../hooks/useAuth';
import { apiErrorMessage } from '../../../services/apiClient';

const OPEN = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP'];

/**
 * Who is handling this order. The owner or a manager can give it to anyone on the team (the list shows how many
 * open orders each person already has, least busy first). Staff can take an unassigned order for themselves.
 */
export function OrderAssignment({ order }: { order: OrderDetail }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canAssignAnyone = user?.role === 'SHOP_OWNER' || user?.role === 'SHOP_MANAGER';
  const open = OPEN.includes(order.status);
  const assignee = order.assignedTo ?? null;

  const { data: team } = useQuery({
    queryKey: ['orders', 'workload'],
    queryFn: ordersApi.workload,
    enabled: canAssignAnyone && open,
  });

  const assign = useMutation({
    mutationFn: (userId: number | null) => ordersApi.assign(order.id, userId),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success(updated.assignedTo ? `Given to ${updated.assignedTo.name ?? 'team member'}` : 'Order is now unassigned');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  if (order.assignedTo === undefined) return null; // not shop staff

  return (
    <section className="mt-6 border border-ink/15 px-4 py-3 rounded-panel" aria-label="Who is handling this order">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-sm text-ink-soft">Handled by</span>
        {canAssignAnyone && open ? (
          <select
            aria-label="Handled by"
            value={assignee?.userId ?? ''}
            disabled={assign.isPending}
            onChange={(e) => assign.mutate(e.target.value ? Number(e.target.value) : null)}
            className="field field-sm min-w-56 font-medium"
          >
            <option value="">Nobody yet</option>
            {team?.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.name} — {m.openOrders} open {m.openOrders === 1 ? 'order' : 'orders'}
                {m.suggested ? ' (least busy)' : ''}
              </option>
            ))}
            {/* Keep the current person visible even if they have since left the team list. */}
            {assignee && team && !team.some((m) => m.userId === assignee.userId) && (
              <option value={assignee.userId}>{assignee.name}</option>
            )}
          </select>
        ) : (
          <span className="font-medium">{assignee ? (assignee.userId === user?.userId ? 'You' : assignee.name) : 'Nobody yet'}</span>
        )}

        {!canAssignAnyone && open && !assignee && (
          <Button variant="pen" loading={assign.isPending} onClick={() => assign.mutate(user!.userId)}>
            Take this order
          </Button>
        )}
        {canAssignAnyone && open && team && (() => {
          const best = team.find((m) => m.suggested);
          return best && best.userId !== assignee?.userId ? (
            <button
              type="button"
              className="text-sm link"
              onClick={() => assign.mutate(best.userId)}
              disabled={assign.isPending}
            >
              Give to {best.name} (least busy)
            </button>
          ) : null;
        })()}
      </div>
    </section>
  );
}
