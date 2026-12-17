import { ProductNames } from './ProductNames';
import { useQuery } from '@tanstack/react-query';
import { MrpSavings } from './MrpSavings';
import { Link } from 'react-router-dom';
import { invoicesApi } from '../features/invoices/invoicesApi';
import { ordersApi } from '../features/orders/ordersApi';
import { Button } from './ui/Button';
import { stepsText } from '../features/cart/priceNotes';

/** The printable bill, shared by the customer app and the shop (counter sales hand over a printed copy). */
export function InvoiceView({ orderId, backTo, backLabel, receiptTo }: { orderId: number; backTo: string; backLabel: string; receiptTo?: string }) {
  const { data: invoice, isLoading, isError } = useQuery({ queryKey: ['invoice', orderId], queryFn: () => invoicesApi.getForOrder(orderId), retry: false });
  const { data: order } = useQuery({ queryKey: ['orders', orderId], queryFn: () => ordersApi.getOne(orderId) });

  if (isLoading) return <p className="text-ink-soft">Loading…</p>;
  if (isError || !invoice) return <p className="text-ink-soft">No bill yet — it's created once payment is confirmed.</p>;

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between print:hidden">
        <Link to={backTo} className="text-sm link">
          ← {backLabel}
        </Link>
        <div className="flex flex-wrap gap-2">
          {receiptTo && (
            <Link to={receiptTo} className="inline-flex items-center bg-pen px-4 py-2 font-medium text-paper hover:bg-pen-deep rounded-control">
              Thermal printer
            </Link>
          )}
          <Button variant="outline" onClick={() => window.print()}>
            Print / save as PDF
          </Button>
        </div>
      </div>

      <div className="mt-4 border border-ink/20 bg-white p-8 print:border-0 print:p-0 rounded-panel">
        <div className="flex justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold">{invoice.shop?.name}</h1>
            {invoice.shop?.address && <p className="text-sm text-ink-soft">{invoice.shop.address}</p>}
            {invoice.shop?.phone && <p className="text-sm text-ink-soft">{invoice.shop.phone}</p>}
          </div>
          <div className="text-right text-sm">
            <div className="text-ink-soft">Invoice</div>
            <div className="num font-medium">{invoice.invoiceNumber}</div>
            <div className="text-ink-soft">Order</div>
            <div className="num">{invoice.order.orderNumber}</div>
            <div className="text-ink-soft">{new Date(invoice.createdAt).toLocaleDateString()}</div>
          </div>
        </div>

        {invoice.customer && (
          <p className="mt-4 text-sm">
            <span className="text-ink-soft">Billed to </span>
            {invoice.customer.name}
            {invoice.customer.mobile && <span className="num text-ink-soft"> · {invoice.customer.mobile}</span>}
          </p>
        )}

        <table className="mt-6 w-full text-left text-sm">
          <thead className="border-b border-ink/30">
            <tr>
              <th className="py-2 font-medium">Product</th>
              <th className="py-2 font-medium">Qty</th>
              <th className="py-2 font-medium">Unit price</th>
              <th className="py-2 font-medium">Discount</th>
              <th className="py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {invoice.items.map((i, idx) => (
              <tr key={idx}>
                <td className="py-2">
                  <ProductNames className="" name={i.productName} nameMr={i.productNameMr} nameHi={i.productNameHi} />
                </td>
                <td className="num py-2">
                  {i.quantity}
                  {i.unit && <span className="text-ink-soft"> {i.unit}</span>}
                </td>
                <td className="num py-2">
                  {i.priceSteps ? <span>{stepsText(i.priceSteps)}</span> : <>₹{i.unitPrice}</>}
                  {i.priceSteps && <div className="text-xs text-ink-soft">older stock at its old price first</div>}
                  {!i.priceSteps && i.listPrice && i.listPrice !== i.unitPrice && <div className="text-xs text-ink-soft">quantity price (normally ₹{i.listPrice})</div>}
                  {i.mrp && <div className="text-xs text-ink-soft">MRP ₹{i.mrp}</div>}
                </td>
                <td className="num py-2">
                  ₹{i.discount}
                  {i.discountSource === 'CUSTOMER' && Number(i.discount) > 0 && <div className="text-xs text-ink-soft">customer discount</div>}
                </td>
                <td className="num py-2 text-right">₹{i.lineTotal}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 ml-auto w-56 space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-ink-soft">Subtotal</span>
            <span className="num">₹{invoice.subtotal}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-soft">Discount</span>
            <span className="num">−₹{invoice.discountTotal}</span>
          </div>
          <div className="flex justify-between border-t border-ink/30 pt-1 font-medium">
            <span>Grand total</span>
            <span className="num">₹{invoice.grandTotal}</span>
          </div>
          <MrpSavings amount={invoice.mrpSavings} past />
        </div>

        {order?.payment && (
          <p className="mt-6 text-sm text-ink-soft">
            Payment: {order.payment.method === 'CASH' ? 'Cash' : 'Online'} — {order.payment.status}
          </p>
        )}
      </div>
    </div>
  );
}
