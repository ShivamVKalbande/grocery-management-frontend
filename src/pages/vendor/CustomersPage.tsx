import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Modal } from '../../components/ui/Modal';
import { TempPasswordCard, type IssuedTempPassword } from '../../components/TempPasswordCard';
import { apiErrorMessage } from '../../services/apiClient';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { customersListApi, type CustomerRow } from '../../features/customers/customersApi';
import { AddCustomerModal } from './components/AddCustomerModal';
import { CustomerDiscountsModal } from './components/CustomerDiscountsModal';

export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [discountsFor, setDiscountsFor] = useState<CustomerRow | null>(null);
  const [loginFor, setLoginFor] = useState<CustomerRow | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', { q, page }],
    queryFn: () => customersListApi.list({ q: q || undefined, page, limit: 20 }),
    placeholderData: keepPreviousData,
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-bold">Customers</h1>
          <p className="mt-2 text-ink-soft">Everyone who buys from your shop. Spend excludes cancelled orders.</p>
        </div>
        <Button onClick={() => setAdding(true)}>Add customer</Button>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <label htmlFor="customer-search" className="text-sm font-medium text-ink-soft">
          Search
        </label>
        <input
          id="customer-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name or mobile number"
          className="field w-72"
        />
      </div>

      <div className="mt-6 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Customer</th>
              <th className="px-4 py-2 font-medium">Orders</th>
              <th className="px-4 py-2 font-medium">Total spent</th>
              <th className="px-4 py-2 font-medium">Last order</th>
              <th className="px-4 py-2 font-medium">Joined</th>
              <th className="px-4 py-2 font-medium">Discount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {isLoading && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-ink-soft">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && data?.data.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-ink-soft">
                  {q ? 'No customer matches.' : 'No customers yet. Share your shop code or registration link.'}
                </td>
              </tr>
            )}
            {data?.data.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <div className="font-medium">
                    {c.name}{' '}
                    {c.loginStatus === 'WAITING' ? (
                      <Badge tone="turmeric">Not signed in yet</Badge>
                    ) : (
                      !c.hasAccount && <Badge tone="neutral">No app account</Badge>
                    )}
                  </div>
                  <div className="num text-ink-soft">{c.mobile ?? "no mobile number"}</div>
                  {c.mobile && (
                    <button className="mt-1 text-xs link" onClick={() => setLoginFor(c)}>
                      {c.hasAccount ? 'New temporary password' : 'Give app sign-in'}
                    </button>
                  )}
                </td>
                <td className="num px-4 py-3">{c.orderCount}</td>
                <td className="num px-4 py-3">₹{c.totalSpent}</td>
                <td className="px-4 py-3 text-ink-soft">{c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString() : '—'}</td>
                <td className="px-4 py-3 text-ink-soft">{new Date(c.joinedAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  {c.name === 'Walk-in customer' && !c.mobile && !c.hasAccount ? (
                    <span className="text-ink-soft">—</span>
                  ) : (
                    <button className="link" onClick={() => setDiscountsFor(c)}>
                      {c.activeDiscounts > 0 ? `${c.activeDiscounts} active` : 'Give discount'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && data.totalPages > 1 && (
        <div className="mt-4 flex items-center gap-4 text-sm">
          <button className="link disabled:opacity-40" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span className="text-ink-soft">
            Page {data.page} of {data.totalPages} · {data.total} customers
          </span>
          <button className="link disabled:opacity-40" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
      {adding && <AddCustomerModal onClose={() => setAdding(false)} />}
      {loginFor && <CustomerLoginModal customer={loginFor} onClose={() => setLoginFor(null)} />}
      {discountsFor && <CustomerDiscountsModal customer={discountsFor} onClose={() => setDiscountsFor(null)} />}
    </div>
  );
}

/** A temporary password for a customer: their first app sign-in, or they forgot their password. */
function CustomerLoginModal({ customer, onClose }: { customer: CustomerRow; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [issued, setIssued] = useState<IssuedTempPassword | null>(null);
  const make = useMutation({
    mutationFn: () => customersListApi.newTempPassword(customer.id),
    onSuccess: (t) => {
      setIssued(t);
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <Modal title={customer.name} onClose={onClose} accent="pen">
      {issued ? (
        <TempPasswordCard name={customer.name} mobile={customer.mobile} issued={issued} />
      ) : (
        <>
          <p className="text-sm text-ink-soft">
            {customer.hasAccount
              ? 'Forgot their password? Make a new temporary one. Their old password stops working and they’re signed out on every phone.'
              : 'Give them a sign-in for the app with their mobile number. You’ll get a temporary password to hand over; they choose their own when they first sign in.'}
          </p>
          <Button variant="pen" className="mt-5" loading={make.isPending} onClick={() => make.mutate()}>
            Make temporary password
          </Button>
        </>
      )}
    </Modal>
  );
}
