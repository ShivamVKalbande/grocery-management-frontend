import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import { shopsApi, type MyShop } from '../../../features/shops/shopsApi';
import { apiErrorMessage } from '../../../services/apiClient';

/** Same rule as the server: name@bank. */
const UPI_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{1,99}@[a-z][a-z0-9]{1,49}$/;

/**
 * Owner: the shop's own UPI ID, so customers can pay online straight into the shop's account.
 * Managers see it (they confirm payments) but can't change it.
 */
export function UpiSettings({ shop, canEdit }: { shop: MyShop; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [upiId, setUpiId] = useState(shop.upiId ?? '');
  const [payeeName, setPayeeName] = useState(shop.upiPayeeName ?? '');
  const [saving, setSaving] = useState(false);

  const cleanId = upiId.trim().toLowerCase();
  const idError = cleanId && !UPI_ID_PATTERN.test(cleanId) ? 'A UPI ID looks like name@bank, for example shivgrocery@okaxis' : null;
  const changed = cleanId !== (shop.upiId ?? '') || payeeName.trim() !== (shop.upiPayeeName ?? '');

  const save = async () => {
    if (idError) return;
    if (!cleanId && shop.upiId && !confirm('Turn off UPI payment? Customers will only be able to pay cash at the shop.')) return;
    setSaving(true);
    try {
      const updated = await shopsApi.updateOrderHandling({ upiId: cleanId || null, upiPayeeName: payeeName.trim() || null });
      queryClient.setQueryData(['shops', 'me'], (old: MyShop | undefined) => ({ ...old, ...updated }));
      toast.success(cleanId ? 'Saved. Customers can now pay you by UPI.' : 'UPI payment turned off');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-6 border border-ink/15 p-6 rounded-panel">
      <h2 className="font-display text-2xl font-bold">Online payment (UPI)</h2>
      <p className="mt-2 text-sm text-ink-soft">
        Customers who choose <span className="font-medium text-ink">Online</span> pay with GPay, PhonePe, Paytm or any UPI app, straight into your
        account. No fees. When the money arrives in your UPI app, open the order and tap <span className="font-medium text-ink">Payment received</span>.
      </p>

      {canEdit ? (
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="upi-id" className="text-sm font-medium text-ink">
              Your shop’s UPI ID
            </label>
            <input
              id="upi-id"
              className={`field w-full ${idError ? 'field-error' : ''}`}
              placeholder="shivgrocery@okaxis"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              aria-invalid={!!idError}
              aria-describedby="upi-id-help"
            />
            {idError ? (
              <p id="upi-id-help" className="text-sm text-brick">
                {idError}
              </p>
            ) : (
              <p id="upi-id-help" className="text-xs text-ink-soft">
                A business UPI ID (from GPay for Business, PhonePe Business, Paytm for Business or your bank) works best. Leave it empty to turn UPI off.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="upi-name" className="text-sm font-medium text-ink">
              Name customers see when paying
            </label>
            <input id="upi-name" className="field w-full" placeholder={shop.name} maxLength={100} value={payeeName} onChange={(e) => setPayeeName(e.target.value)} />
          </div>
          <div>
            <Button loading={saving} disabled={!changed || !!idError} onClick={save}>
              Save
            </Button>
          </div>
        </div>
      ) : (
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="text-ink-soft">UPI ID</dt>
          <dd className="num">{shop.upiId ?? 'Not set: customers pay cash'}</dd>
          <dd className="text-xs text-ink-soft sm:col-span-2">Only the owner can change this.</dd>
        </dl>
      )}
    </section>
  );
}
