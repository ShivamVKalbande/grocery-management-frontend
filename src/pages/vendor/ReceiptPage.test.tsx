import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { invoicesApi, type Invoice } from '../../features/invoices/invoicesApi';
import { ordersApi } from '../../features/orders/ordersApi';
import { shopsApi } from '../../features/shops/shopsApi';
import ReceiptPage from './ReceiptPage';

vi.mock('../../features/invoices/invoicesApi', () => ({ invoicesApi: { getForOrder: vi.fn() } }));
vi.mock('../../features/orders/ordersApi', () => ({ ordersApi: { getOne: vi.fn() } }));
vi.mock('../../features/shops/shopsApi', () => ({ shopsApi: { getMine: vi.fn() } }));

const invoice: Invoice = {
  invoiceNumber: 'SHIV001-INV-000012',
  amount: '145.00',
  createdAt: '2026-12-14T10:30:00Z',
  shop: { name: 'Shiv Grocery Store', address: 'Main Road, Pune', phone: '9876543210' },
  order: { id: 7, orderNumber: 'SHIV001-ORD-000007', createdAt: '2026-12-14T10:00:00Z' },
  customer: { name: 'Rahul', mobile: '9811111111' },
  items: [
    { productName: 'Sugar', productNameMr: 'साखर', productNameHi: 'चीनी', unit: 'KG', quantity: '2.000', unitPrice: '50.00', discount: '5.00', discountSource: 'OFFER', lineTotal: '95.00' },
    { productName: 'Parle-G', unit: 'PIECE', quantity: '5.000', unitPrice: '10.00', discount: '0.00', lineTotal: '50.00' },
  ],
  subtotal: '150.00',
  discountTotal: '5.00',
  grandTotal: '145.00',
  mrpSavings: '10.00',
};

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/vendor/orders/7/receipt']}>
        <Routes>
          <Route path="/vendor/orders/:id/receipt" element={<ReceiptPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  document.getElementById('receipt-page-size')?.remove();
  vi.mocked(invoicesApi.getForOrder).mockResolvedValue(invoice);
  vi.mocked(ordersApi.getOne).mockResolvedValue({ id: 7, payment: { method: 'CASH', status: 'PAID' } } as never);
  vi.mocked(shopsApi.getMine).mockResolvedValue({
    id: 1, name: 'Shiv', shopCode: 'SHIV001', address: null, phone: null, status: 'ACTIVE',
    nameLanguage: 'mr', secondNameLanguage: 'en', names: { main: 'hi', second: 'none', ownChoice: true },
  });
});

describe('thermal bill', () => {
  it("shows the bill in the shop's languages (not the cashier's own), with totals and payment", async () => {
    renderPage();
    const receipt = await screen.findByTestId('thermal-receipt');
    expect(await screen.findByText('साखर')).toBeTruthy(); // shop: मराठी + English, though this person chose हिंदी only
    expect(screen.getByText('Sugar')).toBeTruthy();
    expect(screen.queryByText('चीनी')).toBeNull();
    expect(receipt.textContent).toContain('2 kg × ₹50.00₹100.00'); // before the offer…
    expect(receipt.textContent).toContain('Offer−₹5.00'); // …which is printed under it
    expect(receipt.textContent).toContain('5 pieces × ₹10.00');
    expect(receipt.textContent).toContain('−₹5.00');
    expect(receipt.textContent).toContain('TOTAL₹145.00');
    expect(receipt.textContent).toContain('Cash · Paid');
    expect(receipt.style.width).toBe('48mm'); // 2-inch paper by default
  });

  it('switches to 3-inch paper and remembers it on this device', async () => {
    renderPage();
    const receipt = await screen.findByTestId('thermal-receipt');
    await userEvent.click(screen.getByLabelText('3 inch (80 mm)'));
    expect(receipt.style.width).toBe('72mm');
    expect(localStorage.getItem('billPaperWidth')).toBe('80');
  });

  it('prints a strip the width of the roll, sized to the bill', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderPage();
    await screen.findByTestId('thermal-receipt');
    await userEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(print).toHaveBeenCalled();
    expect(document.getElementById('receipt-page-size')?.textContent).toMatch(/@page \{ size: 58mm \d+mm; margin: 0; \}/);
    window.dispatchEvent(new Event('afterprint'));
    expect(document.getElementById('receipt-page-size')).toBeNull();
  });

  it('says so when there is no bill yet', async () => {
    vi.mocked(invoicesApi.getForOrder).mockRejectedValue(new Error('404'));
    renderPage();
    expect(await screen.findByText(/No bill yet/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Print' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
