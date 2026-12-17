import { forwardRef } from 'react';
import type { Invoice } from '../features/invoices/invoicesApi';
import { stepsText } from '../features/cart/priceNotes';
import { pickNames, type NamePrefs } from '../features/names/names';
import { PRINTABLE_MM, type PaperWidth } from '../features/receipt/paperWidth';
import { formatQty } from '../utils/quantity';
import { addMoney } from '../utils/money';

const Rule = () => <div className="my-1.5 border-t border-dashed border-black" aria-hidden="true" />;

function Row({ left, right, strong = false }: { left: React.ReactNode; right: React.ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-2 ${strong ? 'font-bold' : ''}`}>
      <span className="min-w-0">{left}</span>
      <span className="num shrink-0 text-right">{right}</span>
    </div>
  );
}

const PAYMENT = (p: { method: string; status: string; channel?: string | null }) =>
  `${p.method === 'CASH' ? 'Cash' : p.channel === 'UPI' ? 'UPI' : 'Online'} · ${p.status === 'PAID' ? 'Paid' : 'Not paid yet'}`;

/**
 * The bill for a thermal roll printer: one narrow column, black only (thermal paper has no grey), names in the
 * shop's languages. Widths are the printable area of a 2-inch or 3-inch roll.
 */
export const ThermalReceipt = forwardRef<
  HTMLDivElement,
  { invoice: Invoice; paper: PaperWidth; names: NamePrefs; payment?: { method: string; status: string; channel?: string | null } | null }
>(function ThermalReceipt({ invoice, paper, names, payment }, ref) {
  const small = paper === 58;
  const date = new Date(invoice.createdAt);
  // Medium weight throughout: thin strokes print faint on thermal paper.
  return (
    <div
      ref={ref}
      data-testid="thermal-receipt"
      className={`bg-white font-medium text-black ${small ? 'text-[12px]' : 'text-[13px]'} leading-snug`}
      style={{ width: `${PRINTABLE_MM[paper]}mm`, padding: '2mm 0' }}
    >
      <div className="text-center">
        <div className={`font-bold ${small ? 'text-[16px]' : 'text-[19px]'} leading-tight`}>{invoice.shop?.name}</div>
        {invoice.shop?.address && <div>{invoice.shop.address}</div>}
        {invoice.shop?.phone && <div className="num">Ph: {invoice.shop.phone}</div>}
      </div>
      <Rule />
      <Row left="Bill" right={invoice.invoiceNumber} />
      <Row left="Order" right={invoice.order.orderNumber} />
      <Row
        left={date.toLocaleDateString('en-IN')}
        right={date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
      />
      {invoice.customer && (
        <div>
          {invoice.customer.name}
          {invoice.customer.mobile && <span className="num"> · {invoice.customer.mobile}</span>}
        </div>
      )}
      <Rule />

      {invoice.items.map((i, idx) => {
        const n = pickNames({ name: i.productName, nameHi: i.productNameHi, nameMr: i.productNameMr }, names);
        return (
          <div key={idx} className="py-0.5">
            <div className="font-bold" lang={n.mainLang}>
              {n.main}
            </div>
            {n.second && <div lang={n.secondLang!}>{n.second}</div>}
            {/* The amount before its discount; the discount is printed under it. */}
            <Row
              left={
                <span className="num">
                  {formatQty(i.quantity, i.unit ?? '')} × {i.priceSteps ? stepsText(i.priceSteps) : `₹${i.unitPrice}`}
                </span>
              }
              right={`₹${addMoney(i.lineTotal, i.discount)}`}
            />
            {Number(i.discount) > 0 && <Row left={i.discountSource === 'CUSTOMER' ? '  Your discount' : '  Offer'} right={`−₹${i.discount}`} />}
          </div>
        );
      })}

      <Rule />
      <Row left={`Items: ${invoice.items.length}`} right="" />
      <Row left="Subtotal" right={`₹${invoice.subtotal}`} />
      {Number(invoice.discountTotal) > 0 && <Row left="Discount" right={`−₹${invoice.discountTotal}`} />}
      <div className={`mt-1 ${small ? 'text-[15px]' : 'text-[17px]'}`}>
        <Row left="TOTAL" right={`₹${invoice.grandTotal}`} strong />
      </div>
      {invoice.mrpSavings && Number(invoice.mrpSavings) > 0 && <Row left="You saved on MRP" right={`₹${invoice.mrpSavings}`} />}
      {payment && <div className="mt-1">{PAYMENT(payment)}</div>}
      <Rule />
      <div className="text-center">Thank you! Visit again.</div>
    </div>
  );
});
