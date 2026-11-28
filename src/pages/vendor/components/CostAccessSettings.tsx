import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import { shopsApi, type MyShop } from '../../../features/shops/shopsApi';
import { apiErrorMessage } from '../../../services/apiClient';

/** Owner: whether staff may see and enter purchase prices (the owner and managers always can). */
export function CostAccessSettings({ shop, canEdit }: { shop: MyShop; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [allowed, setAllowed] = useState(!!shop.staffCanSeeCosts);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await shopsApi.updateOrderHandling({ staffCanSeeCosts: allowed });
      await queryClient.invalidateQueries({ queryKey: ['shops', 'me'] });
      toast.success('Saved');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-6 border border-ink/15 p-6 rounded-panel">
      <h2 className="font-display text-2xl font-bold">Purchase prices</h2>
      <p className="mt-2 text-sm text-ink-soft">
        What you pay for your stock shows your profit, so only you and your managers see it. Staff can still record new stock — just the
        quantity. It then waits under <span className="font-medium text-ink">Costs to fill in</span> for you or a manager to add what you paid.
      </p>

      <label className="mt-4 flex items-start gap-3">
        <input
          type="checkbox"
          checked={allowed}
          disabled={!canEdit}
          onChange={(e) => setAllowed(e.target.checked)}
          className="mt-1 h-4 w-4 accent-[var(--color-leaf-deep)]"
        />
        <span>
          <span className="font-medium">Let staff see and enter purchase prices</span>
          <span className="block text-sm text-ink-soft">Staff will see what you pay, the profit on each product, and can type the price when stock arrives.</span>
        </span>
      </label>

      {canEdit ? (
        <div className="mt-5">
          <Button loading={saving} disabled={allowed === !!shop.staffCanSeeCosts} onClick={save}>
            Save
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-ink-soft">Only the owner can change this.</p>
      )}
    </section>
  );
}
