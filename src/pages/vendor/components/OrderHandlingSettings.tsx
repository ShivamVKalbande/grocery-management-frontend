import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import { shopsApi, type MyShop } from '../../../features/shops/shopsApi';
import { apiErrorMessage } from '../../../services/apiClient';

/** Owner: whether new customer orders go to the least busy staff member automatically. */
export function OrderHandlingSettings({ shop, canEdit }: { shop: MyShop; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [autoAssign, setAutoAssign] = useState(!!shop.autoAssignOrders);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await shopsApi.updateOrderHandling({ autoAssignOrders: autoAssign });
      queryClient.setQueryData(['shops', 'me'], updated);
      toast.success('Saved');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-6 border border-ink/15 p-6 rounded-panel">
      <h2 className="font-display text-2xl font-bold">How orders are handled</h2>

      <label className="mt-4 flex items-start gap-3">
        <input
          type="checkbox"
          checked={autoAssign}
          disabled={!canEdit}
          onChange={(e) => setAutoAssign(e.target.checked)}
          className="mt-1 h-4 w-4 accent-[var(--color-leaf-deep)]"
        />
        <span>
          <span className="font-medium">Give each new customer order to the least busy staff member</span>
          <span className="block text-sm text-ink-soft">
            If X is packing 4 orders and Y is packing 1, the next order goes to Y. When it is a tie, it goes to whoever got one longest ago.
            You can still move an order to someone else.
          </span>
        </span>
      </label>

      {canEdit ? (
        <div className="mt-5">
          <Button loading={saving} disabled={autoAssign === !!shop.autoAssignOrders} onClick={save}>
            Save
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-ink-soft">Only the owner can change this.</p>
      )}
    </section>
  );
}
