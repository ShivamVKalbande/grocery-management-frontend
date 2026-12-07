import { useQuery } from '@tanstack/react-query';
import { NavLink, Outlet } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { customerApi } from '../features/customer/customerApi';
import { notificationsApi } from '../features/notifications/notificationsApi';
import { useAuth } from '../hooks/useAuth';
import { NamePrefsProvider } from '../features/names/NamePrefsProvider';

export function CustomerLayout() {
  const { logout } = useAuth();
  const cartCount = useAppSelector((s) => s.cart.lines.length);
  const { data: me } = useQuery({ queryKey: ['customer', 'me'], queryFn: customerApi.me });
  const { data: unread } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => notificationsApi.list({ unreadOnly: true, limit: 1 }),
    refetchInterval: 60_000,
    select: (d) => d.total,
  });

  const items = [
    { label: 'Home', to: '/app', end: true, icon: 'home', bar: true },
    { label: 'Categories', to: '/app/categories', icon: 'grid', bar: true },
    { label: 'Products', to: '/app/products', icon: 'list', bar: false },
    { label: 'Cart', to: '/app/cart', icon: 'bag', bar: true, count: cartCount },
    { label: 'My orders', to: '/app/orders', icon: 'receipt', bar: true },
    { label: 'Updates', to: '/app/notifications', icon: 'bell', bar: true, count: unread ?? 0 },
    { label: 'Profile', to: '/app/profile', icon: 'person', bar: false },
  ];

  return (
    <div className="min-h-screen bg-paper pb-20 md:pb-0">
      {/* The shop's own signboard: every screen says whose shop this is. */}
      <header className="bg-turmeric p-2 text-ink print:hidden md:p-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-[3px] border-2 border-ink/20 px-4 py-3 md:px-6 md:py-4">
          <div className="min-w-0">
            <div className="truncate font-display text-[1.75rem] leading-none font-extrabold [font-stretch:75%] md:text-4xl">{me?.shop.name ?? 'Your shop'}</div>
            {me?.shop.address && <div className="mt-1 hidden truncate text-sm text-ink/70 sm:block">{me.shop.address}</div>}
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            {me && (
              <NavLink to="/app/profile" className="rounded-control px-2 py-1.5 text-sm font-medium hover:bg-ink/10">
                <span className="sr-only">Profile: </span>
                {me.name}
              </NavLink>
            )}
            <button type="button" onClick={logout} className="hidden rounded-control border border-ink/30 px-3 py-1.5 text-sm font-medium hover:bg-ink/10 sm:block">
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Tablet and up: a row of tabs under the board. */}
      <nav aria-label="Shop sections" className="hidden border-b border-ink/10 print:hidden md:block">
        <div className="mx-auto flex max-w-6xl gap-1 px-4 md:px-6">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `-mb-px flex items-center gap-1.5 border-b-[3px] px-3 py-3 text-[0.9375rem] whitespace-nowrap ${
                  isActive ? 'border-turmeric font-semibold text-ink' : 'border-transparent text-ink-soft hover:text-ink'
                }`
              }
            >
              {item.label}
              {!!item.count && <Count n={item.count} />}
            </NavLink>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-8">
        <NamePrefsProvider>
          <Outlet />
        </NamePrefsProvider>
      </main>

      {/* Phone: a thumb-reach tab bar. Products and Profile are one tap away from Home and the board. */}
      <nav aria-label="Shop sections" className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur print:hidden md:hidden">
        <div className="grid grid-cols-5">
          {items
            .filter((i) => i.bar)
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[0.75rem] ${isActive ? 'font-semibold text-ink' : 'text-ink-soft'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`grid h-7 w-12 place-items-center rounded-full ${isActive ? 'bg-turmeric' : ''}`}>
                      <Icon name={item.icon} />
                    </span>
                    {item.label === 'My orders' ? 'Orders' : item.label}
                    {!!item.count && (
                      <span className="absolute top-1 left-1/2 ml-2">
                        <Count n={item.count} />
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
        </div>
      </nav>
    </div>
  );
}

function Count({ n }: { n: number }) {
  return <span className="num min-w-5 rounded-full bg-brick px-1.5 text-center text-[0.6875rem] leading-[1.125rem] font-semibold text-paper">{n}</span>;
}

const ICONS: Record<string, string> = {
  home: 'M3.5 9.5 10 4l6.5 5.5V16a.5.5 0 0 1-.5.5h-3.5v-4h-5v4H4a.5.5 0 0 1-.5-.5z',
  grid: 'M4 4h5v5H4zM11 4h5v5h-5zM4 11h5v5H4zM11 11h5v5h-5z',
  list: 'M7 5h10M7 10h10M7 15h10M3.5 5h.01M3.5 10h.01M3.5 15h.01',
  bag: 'M4.5 7h11l-1 9.5h-9zM7.5 7V5.5a2.5 2.5 0 0 1 5 0V7',
  receipt: 'M5 3.5h10v13l-2-1.2-1.5 1.2-1.5-1.2-1.5 1.2L7 15.3l-2 1.2zM8 7.5h4M8 10.5h4',
  bell: 'M6 13.5V9a4 4 0 0 1 8 0v4.5l1.5 1.5h-11zM8.5 16.5a1.5 1.5 0 0 0 3 0',
  person: 'M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4.5 16.5a5.5 5.5 0 0 1 11 0',
};

function Icon({ name }: { name: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      <path d={ICONS[name]} />
    </svg>
  );
}
