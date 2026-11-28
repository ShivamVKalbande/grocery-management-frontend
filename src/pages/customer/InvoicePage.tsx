import { useParams } from 'react-router-dom';
import { InvoiceView } from '../../components/InvoiceView';

export default function InvoicePage() {
  const orderId = Number(useParams<{ id: string }>().id);
  return <InvoiceView orderId={orderId} backTo={`/app/orders/${orderId}`} backLabel="Back to order" />;
}
