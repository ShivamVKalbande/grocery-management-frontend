import { useQuery } from '@tanstack/react-query';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { reportsApi } from '../../features/reports/reportsApi';
import { inrSigned } from '../../utils/money';

/** ₹24500.00 → ₹24,500.00 (Indian grouping). Display only; the figure itself comes from the server. */
const inr = inrSigned;

function Figure({ label, value, to, flag }: { label: string; value: number; to?: string; flag?: 'turmeric' | 'brick' }) {
  const body = (
    <>
      <div className="flex items-center gap-2 text-sm text-ink-soft">
        {flag && <span aria-hidden className={`size-2 rounded-full ${flag === 'brick' ? 'bg-brick' : 'bg-turmeric'}`} />}
        {label}
      </div>
      <div className="num mt-1 font-display text-[2rem] leading-none font-bold">{value.toLocaleString('en-IN')}</div>
    </>
  );
  const cls = 'block px-5 py-4';
  return to ? (
    <Link to={to} className={`${cls} hover:bg-paper-dim`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Money({ label, value, to, strong }: { label: string; value: string; to?: string; strong?: boolean }) {
  const body = (
    <>
      <div className="text-sm text-ink-soft">{label}</div>
      <div className={`num mt-1 font-display text-[1.75rem] leading-none font-bold ${strong ? (value.startsWith('-') ? 'text-brick' : 'text-leaf-deep') : ''}`}>{inr(value)}</div>
    </>
  );
  return to ? (
    <Link to={to} className="block px-5 py-4 hover:bg-paper-dim">
      {body}
    </Link>
  ) : (
    <div className="block px-5 py-4">{body}</div>
  );
}

export default function VendorHomePage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'SHOP_STAFF';
  const { data, isLoading } = useQuery({ queryKey: ['reports', 'dashboard'], queryFn: reportsApi.dashboard, enabled: !isStaff });
  // The dashboard is owner/manager-only on the server; staff start at the order queue instead.
  if (isStaff) return <Navigate to="/vendor/orders" replace />;

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div>
      <h1 className="font-display text-4xl font-bold">Dashboard</h1>
      <p className="mt-1 text-ink-soft">{today}</p>

      {isLoading && <p className="mt-6 text-ink-soft">Loading…</p>}

      {data && (
        <>
          {/* The till: what came in today, and what was kept. */}
          <section aria-label="Today's money" className="mt-6 grid overflow-hidden rounded-panel bg-pen text-paper sm:grid-cols-[1.4fr_1fr]">
            <div className="px-6 py-6 sm:px-8 sm:py-8">
              <div className="text-paper/75">Today's sales</div>
              <div className="num mt-2 font-display text-5xl leading-none font-extrabold sm:text-6xl">{inr(data.todaysSales)}</div>
            </div>
            <div className="border-t border-paper/20 px-6 py-6 sm:border-t-0 sm:border-l sm:px-8 sm:py-8">
              <div className="text-paper/75">Today's profit</div>
              <div className="num mt-2 font-display text-3xl leading-none font-bold sm:text-4xl">{inr(data.todaysProfit)}</div>
              {data.todaysUncostedLines > 0 && (
                <Link to="/vendor/costs" className="mt-3 inline-block text-sm text-paper/85 underline decoration-paper/40 underline-offset-3 hover:decoration-paper">
                  {data.todaysUncostedLines} sold item{data.todaysUncostedLines === 1 ? ' has' : 's have'} no purchase price
                </Link>
              )}
            </div>
          </section>

          {data.thisMonth && (
            <section aria-label="This month" className="mt-8">
              <h2 className="font-display text-2xl font-bold">This month so far</h2>
              <div className="mt-3 grid grid-cols-1 divide-y divide-ink/10 overflow-hidden rounded-panel border border-ink/15 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <Money label="Profit on goods" value={data.thisMonth.profit} />
                <Money label="Expenses" value={data.thisMonth.expenses} to="/vendor/expenses" />
                {data.thisMonth.netProfit !== null ? (
                  <Money label="Net profit (after expenses and salaries)" value={data.thisMonth.netProfit} strong to="/vendor/reports" />
                ) : (
                  <Money label="Profit after expenses" value={data.thisMonth.profitAfterExpenses} strong to="/vendor/reports" />
                )}
              </div>
            </section>
          )}

          <section aria-label="Orders today" className="mt-8">
            <h2 className="font-display text-2xl font-bold">Orders</h2>
            <div className="mt-3 grid grid-cols-1 divide-y divide-ink/10 overflow-hidden rounded-panel border border-ink/15 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <Figure label="Today's orders" value={data.todaysOrders} to="/vendor/orders" />
              <Figure label="Pending orders" value={data.pendingOrders} to="/vendor/orders" flag={data.pendingOrders > 0 ? 'turmeric' : undefined} />
              <Figure label="Completed today" value={data.completedOrdersToday} />
            </div>
          </section>

          <section aria-label="Shop" className="mt-8">
            <h2 className="font-display text-2xl font-bold">Shop</h2>
            <div className="mt-3 grid grid-cols-1 divide-y divide-ink/10 overflow-hidden rounded-panel border border-ink/15 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <Figure label="Low stock products" value={data.lowStockProducts} to="/vendor/inventory" flag={data.lowStockProducts > 0 ? 'brick' : undefined} />
              <Figure label="Total products" value={data.totalProducts} to="/vendor/products" />
              <Figure label="Total customers" value={data.totalCustomers} to="/vendor/customers" />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
