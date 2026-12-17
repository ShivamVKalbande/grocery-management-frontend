import { useParams } from 'react-router-dom';
import { InvoiceView } from '../../components/InvoiceView';

export default function VendorInvoicePage() {
  const orderId = Number(useParams<{ id: string }>().id);
  return <InvoiceView orderId={orderId} backTo={`/vendor/orders/${orderId}`} backLabel="Back to order" receiptTo={`/vendor/orders/${orderId}/receipt`} />;
}
