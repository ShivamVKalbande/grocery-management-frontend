import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { salaryApi } from '../../features/team/salaryApi';
import SalariesPage from './SalariesPage';

vi.mock('../../features/team/salaryApi', async (orig) => ({ ...(await orig<object>()), salaryApi: { summary: vi.fn() } }));

describe('Salaries', () => {
  it('shows each person’s due, paid and what is still to pay for the month', async () => {
    vi.mocked(salaryApi.summary).mockResolvedValue({
      month: '2026-11',
      data: [
        { userId: 2, name: 'Ravi', role: 'SHOP_STAFF', status: 'ACTIVE', salary: '12000.00', bonus: '1000.00', deductions: '400.00', salaryPaid: '8000.00', advances: '2000.00', due: '12600.00', paid: '10000.00', balance: '2600.00' },
        { userId: 3, name: 'Meena', role: 'SHOP_MANAGER', status: 'ACTIVE', salary: null, bonus: '0.00', deductions: '0.00', salaryPaid: '0.00', advances: '0.00', due: '0.00', paid: '0.00', balance: '0.00' },
      ],
      totals: { due: '12600.00', paid: '10000.00', balance: '2600.00' },
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <SalariesPage />
        </MemoryRouter>
      </QueryClientProvider>
    );
    const ravi = (await screen.findByRole('link', { name: 'Ravi' })).closest('tr')!;
    expect(ravi.textContent).toContain('₹12,600');
    expect(ravi.textContent).toContain('₹2,600');
    expect(screen.getByRole('link', { name: 'Ravi' }).getAttribute('href')).toBe('/vendor/team/2');
    expect(screen.getByText('not set')).toBeTruthy();
  });
});
