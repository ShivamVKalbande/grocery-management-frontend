import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { label: 'Shops', to: '/admin', end: true },
  { label: 'Master product list', to: '/admin/master' },
];

export function AdminLayout() {
  const { logout } = useAuth();

  return (
    <div className="min-h-screen bg-paper">
      <header className="bg-ink text-paper">
        <div className="mx-auto flex max-w-[84rem] items-center justify-between gap-4 px-4 pt-4 sm:px-6 lg:px-10">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-2xl font-bold">Apna Dukaan</span>
            <span className="text-sm text-paper/60">Platform admin</span>
          </div>
          <button type="button" onClick={logout} className="rounded-control border border-paper/30 px-3 py-1.5 text-sm font-medium hover:bg-paper/10">
            Sign out
          </button>
        </div>
        <nav aria-label="Admin menu" className="mx-auto flex max-w-[84rem] gap-1 overflow-x-auto px-2 pt-3 sm:px-4 lg:px-8">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-t-control px-4 py-2.5 text-[0.9375rem] whitespace-nowrap ${isActive ? 'bg-paper font-semibold text-ink' : 'text-paper/70 hover:text-paper'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-[84rem] px-4 py-6 sm:px-6 md:py-8 lg:px-10">
        <Outlet />
      </main>
    </div>
  );
}
