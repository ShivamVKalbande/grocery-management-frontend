import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { customersListApi, type CustomerRow } from '../../../features/customers/customersApi';
import { productsApi } from '../../../features/products/productsApi';
import { CustomerDiscountsModal, validateCustomerDiscount } from './CustomerDiscountsModal';

vi.mock('../../../features/customers/customersApi', () => ({ customersListApi: { discounts: vi.fn(), addDiscount: vi.fn(), removeDiscount: vi.fn() } }));
vi.mock('../../../features/products/productsApi', () => ({ productsApi: { list: vi.fn() } }));
const list = vi.mocked(customersListApi.discounts);
const add = vi.mocked(customersListApi.addDiscount);

const rahul: CustomerRow = { id: 5, name: 'Rahul', mobile: '9200000001', email: null, status: 'ACTIVE', joinedAt: '2026-10-01', orderCount: 3, totalSpent: '400.00', lastOrderAt: null, hasAccount: true, activeDiscounts: 0 };
const renderModal = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <CustomerDiscountsModal customer={rahul} onClose={() => {}} />
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  list.mockResolvedValue([]);
  add.mockResolvedValue({ id: 1, product: null, discountType: 'PERCENT', value: '5.00', startsAt: null, endsAt: null, isActive: true, note: null, createdAt: '2026-11-11' });
  vi.mocked(productsApi.list).mockResolvedValue({
    data: [{ id: 3, name: 'Sugar', unit: 'KG', sellingPrice: '36.00' } as never],
    page: 1, limit: 6, total: 1, totalPages: 1,
  });
});

describe('discounts for one customer', () => {
  it('gives 5% off everything with exactly what was entered', async () => {
    renderModal();
    expect(await screen.findByText('No discounts yet.')).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Value'), '5');
    await userEvent.type(screen.getByLabelText('Note for your team (optional)'), 'regular');
    await userEvent.click(screen.getByRole('button', { name: 'Give discount' }));
    await waitFor(() => expect(add).toHaveBeenCalledWith(5, { discountType: 'PERCENT', value: '5', note: 'regular' }));
  });

  it('gives ₹2 off per KG of one chosen product', async () => {
    renderModal();
    await userEvent.click(screen.getByLabelText('On one product'));
    await userEvent.type(screen.getByLabelText('Product'), 'sug');
    await userEvent.click(await screen.findByRole('button', { name: /Sugar/ }));
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'FLAT');
    await userEvent.type(screen.getByLabelText('Value'), '2');
    await userEvent.click(screen.getByRole('button', { name: 'Give discount' }));
    await waitFor(() => expect(add).toHaveBeenCalledWith(5, { discountType: 'FLAT', value: '2', productId: 3 }));
  });

  it('won’t send a discount that makes no sense', async () => {
    renderModal();
    await userEvent.type(screen.getByLabelText('Value'), '150');
    await userEvent.click(screen.getByRole('button', { name: 'Give discount' }));
    expect(await screen.findByText('A percentage can’t be more than 100')).toBeTruthy();
    expect(add).not.toHaveBeenCalled();
  });
});

describe('validateCustomerDiscount', () => {
  it('matches the server’s rules', () => {
    expect(validateCustomerDiscount('ALL', 'FLAT', '5', null, '', '')).toMatch(/percentage/);
    expect(validateCustomerDiscount('ONE', 'FLAT', '5', null, '', '')).toBe('Choose the product');
    expect(validateCustomerDiscount('ALL', 'PERCENT', '0', null, '', '')).toMatch(/Enter the discount/);
    expect(validateCustomerDiscount('ALL', 'PERCENT', '5', null, '2026-11-01', '2026-11-10')).toMatch(/before the start/);
    expect(validateCustomerDiscount('ALL', 'PERCENT', '5', null, '', '')).toBeNull();
  });
});
