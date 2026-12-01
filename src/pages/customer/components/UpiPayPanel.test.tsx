import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { paymentsApi } from '../../../features/payments/paymentsApi';
import { UpiPayPanel } from './UpiPayPanel';

vi.mock('qrcode', () => ({ default: { toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,QR') } }));
vi.mock('../../../features/payments/paymentsApi', () => ({ paymentsApi: { upiDetails: vi.fn(), sayPaid: vi.fn() } }));

const details = {
  orderNumber: 'SHIV001-ORD-000007',
  amount: '91.00',
  upiId: 'shivgrocery@okaxis',
  payeeName: 'Shiv Grocery',
  note: 'Order SHIV001-ORD-000007',
  upiLink: 'upi://pay?pa=shivgrocery%40okaxis&pn=Shiv%20Grocery&am=91.00&cu=INR&tn=Order%20SHIV001-ORD-000007',
  customerPaidAt: null,
  customerRef: null,
};

const renderPanel = (customerPaidAt: string | null = null) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <UpiPayPanel orderId={7} customerPaidAt={customerPaidAt} />
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(paymentsApi.upiDetails).mockResolvedValue(details);
  vi.mocked(paymentsApi.sayPaid).mockResolvedValue({ status: 'PENDING' });
});

describe('Pay by UPI', () => {
  it("links to the server's upi:// address and shows it as a QR code", async () => {
    renderPanel();
    const open = await screen.findByRole('link', { name: 'Open UPI app to pay' });
    expect(open.getAttribute('href')).toBe(details.upiLink);
    expect(await screen.findByAltText(/UPI QR code to pay ₹91.00 to Shiv Grocery/)).toBeTruthy();
    expect(screen.getByText('shivgrocery@okaxis')).toBeTruthy();
    // iPhone links: same details, the app's own start.
    expect(screen.getByRole('link', { name: 'GPay' }).getAttribute('href')).toBe(details.upiLink.replace('upi://pay?', 'gpay://upi/pay?'));
    expect(screen.getByRole('link', { name: 'PhonePe' }).getAttribute('href')).toMatch(/^phonepe:\/\/upi\/pay\?pa=shivgrocery%40okaxis&/);
  });

  it('checks the reference, then sends "I have paid" with it', async () => {
    renderPanel();
    const ref = await screen.findByLabelText(/UPI reference/);
    await userEvent.type(ref, '12-34');
    expect(screen.getByText(/12-digit number/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'I have paid' }) as HTMLButtonElement).disabled).toBe(true);
    await userEvent.clear(ref);
    await userEvent.type(ref, '412345678901');
    await userEvent.click(screen.getByRole('button', { name: 'I have paid' }));
    await waitFor(() => expect(paymentsApi.sayPaid).toHaveBeenCalledWith(7, '412345678901'));
  });

  it('after saying paid, shows that the shop is checking instead of the pay button', async () => {
    renderPanel('2026-12-01T07:00:00Z');
    expect(await screen.findByText(/You said you paid/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Open UPI app to pay' })).toBeNull();
  });

  it("shows the server's message when the shop has stopped taking UPI", async () => {
    vi.mocked(paymentsApi.upiDetails).mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: { code: 'UPI_NOT_SET_UP', message: 'The shop has stopped taking UPI for now. Pay at the counter when you collect your order.' } } },
    });
    renderPanel();
    expect(await screen.findByText(/stopped taking UPI/)).toBeTruthy();
  });
});
