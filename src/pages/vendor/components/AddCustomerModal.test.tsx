import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { customersListApi } from '../../../features/customers/customersApi';
import { AddCustomerModal } from './AddCustomerModal';

vi.mock('../../../features/customers/customersApi', () => ({ customersListApi: { create: vi.fn() } }));
const create = vi.mocked(customersListApi.create);

const renderModal = (onAdded = vi.fn()) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AddCustomerModal onClose={() => {}} onAdded={onAdded} />
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  create.mockResolvedValue({ id: 5, name: 'Geeta Bai', mobile: null, hasAccount: false });
});

describe('Add customer', () => {
  it('needs only a name — a phone number is optional, since many customers have none', async () => {
    const onAdded = vi.fn();
    renderModal(onAdded);
    await userEvent.type(screen.getByLabelText('Name'), 'Geeta Bai');
    await userEvent.click(screen.getByRole('button', { name: 'Add customer' }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0]).toStrictEqual({ name: 'Geeta Bai', mobile: undefined });
    await waitFor(() => expect(onAdded).toHaveBeenCalled());
  });

  it('rejects a name that is too short, and a number that is not plausible', async () => {
    renderModal();
    await userEvent.type(screen.getByLabelText('Name'), 'G');
    await userEvent.type(screen.getByLabelText('Mobile number (optional)'), '12345');
    await userEvent.click(screen.getByRole('button', { name: 'Add customer' }));
    expect(await screen.findByText('Enter their name')).toBeTruthy();
    expect(screen.getByText('Enter a valid mobile number, or leave it blank')).toBeTruthy();
    expect(create).not.toHaveBeenCalled();
  });

  it('with a mobile number, shows the temporary password to hand over before closing', async () => {
    create.mockResolvedValue({ id: 6, name: 'Rahul Patil', mobile: '9822000001', hasAccount: true, tempPassword: 'Kp7xQm2a', tempPasswordExpiresAt: '2026-11-25T10:00:00Z' });
    renderModal();
    await userEvent.type(screen.getByLabelText('Name'), 'Rahul Patil');
    await userEvent.type(screen.getByLabelText('Mobile number (optional)'), '9822000001');
    await userEvent.click(screen.getByRole('button', { name: 'Add customer' }));
    expect((await screen.findByTestId('temp-password')).textContent).toBe('Kp7xQm2a');
    expect(screen.getByRole('link', { name: 'Send on WhatsApp' }).getAttribute('href')).toContain('wa.me/919822000001');
    expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();
  });

  it('says so when the number already has a sign-in elsewhere', async () => {
    create.mockResolvedValue({ id: 7, name: 'Shared', mobile: '9822000006', hasAccount: false, loginNote: 'This number already has a sign-in elsewhere, so no login was made.' });
    renderModal();
    await userEvent.type(screen.getByLabelText('Name'), 'Shared');
    await userEvent.type(screen.getByLabelText('Mobile number (optional)'), '9822000006');
    await userEvent.click(screen.getByRole('button', { name: 'Add customer' }));
    expect(await screen.findByText(/already has a sign-in elsewhere/)).toBeTruthy();
  });
});
