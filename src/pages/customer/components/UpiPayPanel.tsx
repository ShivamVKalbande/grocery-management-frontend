import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import { paymentsApi } from '../../../features/payments/paymentsApi';
import { apiErrorMessage } from '../../../services/apiClient';

const REF_PATTERN = /^[A-Za-z0-9]{6,30}$/;

/**
 * iPhones don't always open a plain upi:// link, so each app's own address is offered as well. Same details:
 * only the start of the link changes (the UPI app makers' documented iOS prefixes).
 */
const IOS_APPS: [string, string][] = [
  ['GPay', 'gpay://upi/pay?'],
  ['PhonePe', 'phonepe://upi/pay?'],
  ['Paytm', 'paytm://upi/pay?'],
];
const appLink = (upiLink: string, prefix: string) => upiLink.replace(/^upi:\/\/pay\?/, prefix);

/**
 * The customer pays the shop by UPI: a button that opens their UPI app (on a phone), a QR code to scan
 * (on a computer), and "I have paid". Saying so only asks the shop to check; it stays unpaid until the
 * shop sees the money arrive and confirms it.
 */
export function UpiPayPanel({ orderId, customerPaidAt }: { orderId: number; customerPaidAt: string | null | undefined }) {
  const queryClient = useQueryClient();
  const [qr, setQr] = useState<string | null>(null);
  const [reference, setReference] = useState('');
  const [editing, setEditing] = useState(false);

  const { data, error, isLoading } = useQuery({ queryKey: ['payments', 'upi', orderId], queryFn: () => paymentsApi.upiDetails(orderId), retry: false });

  useEffect(() => {
    if (!data) return;
    let cancelled = false;
    QRCode.toDataURL(data.upiLink, { width: 360, margin: 2, errorCorrectionLevel: 'M' })
      .then((url) => !cancelled && setQr(url))
      .catch(() => !cancelled && setQr(null));
    return () => {
      cancelled = true;
    };
  }, [data]);

  const sayPaid = useMutation({
    mutationFn: () => paymentsApi.sayPaid(orderId, reference.trim() || undefined),
    onSuccess: () => {
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ['orders', orderId] });
      queryClient.invalidateQueries({ queryKey: ['payments', 'upi', orderId] });
      toast.success('Thank you. The shop will check and confirm your payment.');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const copyId = async () => {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.upiId);
      toast.success('UPI ID copied');
    } catch {
      toast.error('Couldn’t copy. Type the UPI ID in your app.');
    }
  };

  if (isLoading) return <p className="mt-6 text-sm text-ink-soft">Loading payment details…</p>;
  if (error || !data) {
    return <p className="mt-6 border border-brick/40 bg-paper-dim px-4 py-3 text-sm rounded-panel">{apiErrorMessage(error)}</p>;
  }

  const refError = reference.trim() && !REF_PATTERN.test(reference.trim()) ? 'The UPI reference is the 12-digit number your UPI app shows under the payment' : null;
  const waiting = !!customerPaidAt && !editing;

  return (
    <section className="mt-6 border border-ink/15 p-5 rounded-panel" aria-labelledby="upi-pay-title">
      <h2 id="upi-pay-title" className="font-display text-2xl font-bold">
        Pay <span className="num">₹{data.amount}</span> by UPI
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        To <span className="font-medium text-ink">{data.payeeName}</span> · <span className="num">{data.upiId}</span>
      </p>

      {waiting ? (
        <div className="mt-4 border border-leaf/40 bg-leaf-tint px-4 py-3 text-sm rounded-panel">
          <strong className="font-medium">You said you paid</strong> {new Date(customerPaidAt!).toLocaleString()}
          {data.customerRef ? (
            <>
              {' '}
              (UPI ref <span className="num">{data.customerRef}</span>)
            </>
          ) : null}
          . The shop is checking that the money arrived; this page updates when they confirm.
          <div className="mt-2">
            <button type="button" className="link text-sm" onClick={() => setEditing(true)}>
              Add or change the UPI reference
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex flex-col gap-2">
              {/* On a phone this opens the list of UPI apps with everything filled in. */}
              <a href={data.upiLink} className="inline-flex min-h-11 items-center justify-center rounded-control bg-turmeric px-5 py-2 font-semibold text-ink hover:bg-[#e3a100]">
                Open UPI app to pay
              </a>
              <p className="text-xs text-ink-soft">
                iPhone?{' '}
                {IOS_APPS.map(([name, prefix], i) => (
                  <span key={name}>
                    {i > 0 && ' · '}
                    <a className="link" href={appLink(data.upiLink, prefix)}>
                      {name}
                    </a>
                  </span>
                ))}
              </p>
              <button type="button" className="link text-left text-sm" onClick={copyId}>
                Copy UPI ID
              </button>
              <p className="max-w-xs text-xs text-ink-soft">
                Check the amount is <span className="num">₹{data.amount}</span> and the note says {data.note} before you pay.
              </p>
            </div>
            {qr && (
              <figure className="text-center">
                <img src={qr} alt={`UPI QR code to pay ₹${data.amount} to ${data.payeeName}`} className="mx-auto h-44 w-44 border border-ink/15 rounded-panel" />
                <figcaption className="mt-1 text-xs text-ink-soft">On a computer? Scan with your phone’s UPI app.</figcaption>
              </figure>
            )}
          </div>

          <div className="mt-5 border-t border-ink/10 pt-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="upi-ref" className="text-sm font-medium text-ink">
                UPI reference (optional)
              </label>
              <input
                id="upi-ref"
                className={`field w-full sm:w-72 ${refError ? 'field-error' : ''}`}
                inputMode="text"
                placeholder="12-digit number from your UPI app"
                value={reference}
                maxLength={30}
                onChange={(e) => setReference(e.target.value)}
                aria-invalid={!!refError}
                aria-describedby={refError ? 'upi-ref-error' : undefined}
              />
              {refError && (
                <p id="upi-ref-error" className="text-sm text-brick">
                  {refError}
                </p>
              )}
            </div>
            <Button variant="leaf" className="mt-3" disabled={!!refError} loading={sayPaid.isPending} onClick={() => sayPaid.mutate()}>
              I have paid
            </Button>
            <p className="mt-2 text-xs text-ink-soft">The shop confirms once the money reaches them. You can also pay cash when you collect.</p>
          </div>
        </>
      )}
    </section>
  );
}
