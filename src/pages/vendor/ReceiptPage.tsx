import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ThermalReceipt } from '../../components/ThermalReceipt';
import { Button } from '../../components/ui/Button';
import { invoicesApi } from '../../features/invoices/invoicesApi';
import { DEFAULT_NAME_PREFS } from '../../features/names/names';
import { ordersApi } from '../../features/orders/ordersApi';
import { savedPaperWidth, savePaperWidth, type PaperWidth } from '../../features/receipt/paperWidth';
import { printReceipt } from '../../features/receipt/printReceipt';
import { shopsApi } from '../../features/shops/shopsApi';

/**
 * Print the bill on a 2-inch or 3-inch thermal roll printer. A page of its own (no menu), so nothing but the bill
 * reaches the printer. Names print in the shop's languages, since the paper goes to the customer.
 */
export default function ReceiptPage() {
  const orderId = Number(useParams().id);
  const [paper, setPaper] = useState<PaperWidth>(savedPaperWidth);
  const receiptRef = useRef<HTMLDivElement>(null);

  const { data: invoice, isLoading, isError } = useQuery({ queryKey: ['invoice', orderId], queryFn: () => invoicesApi.getForOrder(orderId), retry: false });
  const { data: order } = useQuery({ queryKey: ['orders', orderId], queryFn: () => ordersApi.getOne(orderId) });
  const { data: shop } = useQuery({ queryKey: ['shops', 'me'], queryFn: shopsApi.getMine, staleTime: 5 * 60_000 });
  const names = shop?.nameLanguage ? { main: shop.nameLanguage, second: shop.secondNameLanguage ?? 'none' } : DEFAULT_NAME_PREFS;

  const choose = (w: PaperWidth) => {
    setPaper(w);
    savePaperWidth(w);
  };

  return (
    <div className="min-h-screen bg-paper-dim px-4 py-6 print:bg-white print:p-0">
      <div className="mx-auto max-w-md print:hidden">
        <Link to={`/vendor/orders/${orderId}`} className="link text-sm">
          ← Back to order
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold">Print bill</h1>

        <fieldset className="mt-4">
          <legend className="text-sm font-medium text-ink">Printer paper</legend>
          <div className="mt-1 flex gap-2">
            {([58, 80] as const).map((w) => (
              <label key={w} className={`flex cursor-pointer items-center gap-2 border px-3 py-2 rounded-control ${paper === w ? 'border-pen bg-white font-medium' : 'border-ink/20'}`}>
                <input type="radio" name="paper" checked={paper === w} onChange={() => choose(w)} />
                {w === 58 ? '2 inch (58 mm)' : '3 inch (80 mm)'}
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-ink-soft">Remembered on this device.</p>
        </fieldset>

        <Button className="mt-4 w-full" disabled={!invoice} onClick={() => receiptRef.current && printReceipt(receiptRef.current, paper)}>
          Print
        </Button>
        <details className="mt-3 text-sm text-ink-soft">
          <summary className="cursor-pointer">First time? Printer settings</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Computer: choose the thermal printer, set Margins to “None”, Scale to 100 and turn off “Headers and footers”. Chrome remembers this.</li>
            <li>Android phone with a Bluetooth printer: install the free RawBT app, pair the printer in it once, then pick RawBT in the print screen.</li>
            <li>Bill too small or cut off? Check the 2 inch / 3 inch choice matches your paper roll.</li>
          </ul>
        </details>
      </div>

      <div className="mx-auto mt-6 flex w-fit justify-center bg-white p-3 shadow-sm print:mt-0 print:p-0 print:shadow-none">
        {isLoading && <p className="text-ink-soft">Loading…</p>}
        {(isError || (!isLoading && !invoice)) && <p className="max-w-60 text-ink-soft">No bill yet — it's created once payment is confirmed.</p>}
        {invoice && <ThermalReceipt ref={receiptRef} invoice={invoice} paper={paper} names={names} payment={order?.payment} />}
      </div>
    </div>
  );
}
