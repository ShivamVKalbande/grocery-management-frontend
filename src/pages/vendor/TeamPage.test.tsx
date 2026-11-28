import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { teamApi, type TeamMember } from '../../features/team/teamApi';
import TeamPage from './TeamPage';

vi.mock('../../features/team/teamApi', () => ({ teamApi: { list: vi.fn(), add: vi.fn(), update: vi.fn(), newTempPassword: vi.fn() } }));
const list = vi.mocked(teamApi.list);
const add = vi.mocked(teamApi.add);
const update = vi.mocked(teamApi.update);

const base = { createdAt: '2026-10-01T00:00:00Z' };
const members: TeamMember[] = [
  { ...base, userId: 1, name: 'Olivia Owner', mobile: '9100000001', role: 'SHOP_OWNER', status: 'ACTIVE' },
  { ...base, userId: 2, name: 'Meena Manager', mobile: '9100000002', role: 'SHOP_MANAGER', status: 'ACTIVE' },
  { ...base, userId: 3, name: 'Sanjay Staff', mobile: '9100000003', role: 'SHOP_STAFF', status: 'INACTIVE' },
];

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
      <MemoryRouter>
        <TeamPage />
      </MemoryRouter>
    </QueryClientProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  list.mockResolvedValue(members);
  add.mockResolvedValue({ ...members[1], name: 'Ravi Kumar', mobile: '9300000001', tempPassword: 'Kp7xQm2a', tempPasswordExpiresAt: '2026-11-25T10:00:00Z' });
  vi.mocked(teamApi.newTempPassword).mockResolvedValue({ tempPassword: 'Zr4tWn8b', tempPasswordExpiresAt: '2026-11-25T10:00:00Z' });
  update.mockResolvedValue(members[1]);
});
afterEach(() => vi.restoreAllMocks());

describe('Team page', () => {
  it('lists everyone, shows who is deactivated, and offers no controls over the owner', async () => {
    renderPage();
    expect(await screen.findByText('Meena Manager')).toBeTruthy();
    expect(screen.getByText('Deactivated')).toBeTruthy();
    expect(screen.getByText('You')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Access' })).toHaveLength(2); // manager and staff only
  });

  it('adds a person with what was typed — no password to choose — and shows their temporary password once', async () => {
    renderPage();
    await screen.findByText('Meena Manager');
    await userEvent.click(screen.getByRole('button', { name: 'Add team member' }));
    expect(screen.queryByLabelText('Password')).toBeNull();
    await userEvent.type(screen.getByLabelText('Name'), 'Ravi Kumar');
    await userEvent.type(screen.getByLabelText('Mobile number'), '9300000001');
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'SHOP_MANAGER');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(add).toHaveBeenCalledTimes(1));
    expect(add.mock.calls[0][0]).toEqual({ name: 'Ravi Kumar', mobile: '9300000001', role: 'SHOP_MANAGER' });
    expect((await screen.findByTestId('temp-password')).textContent).toBe('Kp7xQm2a');
    expect(screen.getByText(/won’t be shown again/)).toBeTruthy();
    const wa = screen.getByRole('link', { name: 'Send on WhatsApp' }).getAttribute('href')!;
    expect(wa).toContain('https://wa.me/919300000001');
    expect(decodeURIComponent(wa)).toContain('Temporary password: Kp7xQm2a');
  });

  it('forgot password: makes a new temporary password from the person\'s Access window', async () => {
    renderPage();
    await userEvent.click((await screen.findAllByRole('button', { name: 'Access' }))[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Make new temporary password' }));
    await waitFor(() => expect(teamApi.newTempPassword).toHaveBeenCalledWith(2));
    expect((await screen.findByTestId('temp-password')).textContent).toBe('Zr4tWn8b');
  });

  it('shows who hasn\'t signed in with their temporary password yet', async () => {
    list.mockResolvedValue([...members, { ...base, userId: 4, name: 'New Nikhil', mobile: '9100000004', role: 'SHOP_STAFF', status: 'ACTIVE', loginStatus: 'WAITING' }]);
    renderPage();
    expect(await screen.findByText('Not signed in yet')).toBeTruthy();
  });

  it('asks before deactivating, then cuts access; reactivating needs no confirmation', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderPage();
    await screen.findByText('Meena Manager');
    const [manageMeena, manageSanjay] = screen.getAllByRole('button', { name: 'Access' });

    await userEvent.click(manageMeena);
    await userEvent.click(screen.getByRole('button', { name: 'Deactivate access' }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(update).toHaveBeenCalledWith(2, { status: 'INACTIVE' }));

    await userEvent.click(manageSanjay);
    await userEvent.click(await screen.findByRole('button', { name: 'Reactivate access' }));
    await waitFor(() => expect(update).toHaveBeenCalledWith(3, { status: 'ACTIVE' }));
    expect(confirmSpy).toHaveBeenCalledTimes(1); // still just the one, for deactivating
  });

  it('does nothing if "Deactivate" is declined at the confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderPage();
    await userEvent.click((await screen.findAllByRole('button', { name: 'Access' }))[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Deactivate access' }));
    expect(update).not.toHaveBeenCalled();
  });

  it('sends only what changed when saving', async () => {
    renderPage();
    await userEvent.click((await screen.findAllByRole('button', { name: 'Access' }))[0]); // Meena, a manager
    const dialog = screen.getByRole('dialog');
    await userEvent.selectOptions(within(dialog).getByLabelText('Role'), 'SHOP_STAFF');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0]).toEqual([2, { role: 'SHOP_STAFF' }]);
  });
});
