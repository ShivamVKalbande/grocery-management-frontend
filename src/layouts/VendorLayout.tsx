import { Fragment, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { NavLink, Outlet } from 'react-router-dom';
import { notificationsApi } from '../features/notifications/notificationsApi';
import { shopsApi } from '../features/shops/shopsApi';
import { useAuth } from '../hooks/useAuth';
import { useCanSeeCosts } from '../hooks/useCanSeeCosts';
import { inventoryApi } from '../features/inventory/inventoryApi';
import { navItemsFor } from './vendorNav';
import { NamePrefsProvider } from '../features/names/NamePrefsProvider';
import { NameLanguagePicker } from '../features/names/NameLanguagePicker';

export function VendorLayout() {
  const { logout, user } = useAuth();
  const { data: unread } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => notificationsApi.list({ unreadOnly: true, limit: 1 }),
    refetchInterval: 20_000,
    refetchOnWindowFocus: true,
    select: (d) => d.total,
  });
  // A new notification is usually about an order (new order, one given to you, cancelled): refresh order screens now.
  const queryClient = useQueryClient();
  const lastUnread = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (unread !== undefined && lastUnread.current !== undefined && unread > lastUnread.current) {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    }
    lastUnread.current = unread;
  }, [unread, queryClient]);
  const { data: shop } = useQuery({ queryKey: ['shops', 'me'], queryFn: shopsApi.getMine, staleTime: 5 * 60_000 });
  const canSeeCosts = useCanSeeCosts();
  const { data: missingCosts } = useQuery({
    queryKey: ['inventory', 'missing-costs', 'count'],
    queryFn: inventoryApi.missingCostCount,
    enabled: canSeeCosts,
    refetchInterval: 120_000,
  });
  const items = user ? navItemsFor(user.role, canSeeCosts) : [];
  const countFor = (to: string) => (to === '/vendor/notifications' ? unread : to === '/vendor/costs' ? missingCosts : undefined) || 0;

  // Phone and tablet: the menu is a drawer. It closes when you pick a page.
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const shopName = shop?.name ?? 'Your shop';
  const menu = (
    <nav aria-label="Shop menu" className="flex flex-col gap-0.5">
      {items.map((item, i) => {
        const count = countFor(item.to);
        // A small heading where a new group starts (Sell, Stock, Money, Shop).
        const heading = item.group && item.group !== items[i - 1]?.group ? item.group : null;
        return (
          <Fragment key={item.to}>
          {heading && (
            <div className="px-4 pt-3 pb-0.5 text-xs font-semibold tracking-wide text-ink-soft/80 uppercase" role="presentation">
              {heading}
            </div>
          )}
          <NavLink
            to={item.to}
            end={item.end}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `relative flex min-h-9 items-center justify-between gap-2 rounded-control py-1.5 pr-2 pl-4 text-[0.9375rem] ${
                isActive
                  ? 'bg-paper font-semibold text-pen-deep before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-pen'
                  : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
              }`
            }
          >
            <span>{item.label}</span>
            {count > 0 && (
              <span
                className={`num min-w-6 rounded-full px-1.5 text-center text-xs leading-5 font-semibold ${
                  item.to === '/vendor/notifications' ? 'bg-brick text-paper' : 'bg-turmeric text-ink'
                }`}
              >
                {count}
                <span className="sr-only">{item.to === '/vendor/notifications' ? ' unread' : ' to fill in'}</span>
              </span>
            )}
          </NavLink>
          </Fragment>
        );
      })}
    </nav>
  );

  // Shown in the sidebar and the drawer, so each copy needs its own id.
  const signOut = (where: string) => (
    <>
      <NameLanguagePicker className="px-2 pb-2" id={`names-${where}`} />
      <button type="button" onClick={logout} className="w-full rounded-control px-4 py-2 text-left text-sm text-ink-soft hover:bg-ink/5 hover:text-ink">
        Sign out
      </button>
    </>
  );

  return (
    <div className="min-h-screen bg-paper lg:flex">
      {/* Desktop: a steady sidebar. */}
      <aside className="hidden w-64 shrink-0 border-r border-ink/10 bg-paper-dim lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="border-b border-ink/10 px-5 pt-6 pb-5">
          <div className="font-display text-[1.625rem] leading-none font-bold text-ink">{shopName}</div>
          {shop?.shopCode && <div className="num mt-1.5 text-sm text-ink-soft">Shop code {shop.shopCode}</div>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">{menu}</div>
        <div className="border-t border-ink/10 p-3">{signOut('sidebar')}</div>
      </aside>

      {/* Phone / tablet: a slim top bar and a drawer. */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-ink/10 bg-paper/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          className="grid size-10 place-items-center rounded-control border border-ink/15 text-ink"
        >
          <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M3 6h14M3 10h14M3 14h9" />
          </svg>
        </button>
        <div className="min-w-0 flex-1 truncate font-display text-xl font-bold">{shopName}</div>
        {!!unread && (
          <NavLink to="/vendor/notifications" className="num rounded-full bg-brick px-2.5 text-sm leading-7 font-semibold text-paper">
            {unread}
            <span className="sr-only"> unread notifications</span>
          </NavLink>
        )}
      </header>
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Shop menu">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col bg-paper-dim shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-ink/10 px-5 pt-5 pb-4">
              <div className="min-w-0">
                <div className="font-display text-2xl leading-none font-bold">{shopName}</div>
                {shop?.shopCode && <div className="num mt-1.5 text-sm text-ink-soft">Shop code {shop.shopCode}</div>}
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="grid size-9 shrink-0 place-items-center rounded-control text-ink-soft hover:bg-ink/5"
              >
                <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
                </svg>
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">{menu}</div>
            <div className="border-t border-ink/10 p-3">{signOut('drawer')}</div>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[84rem] min-w-0 flex-1 px-4 py-6 sm:px-6 md:py-8 lg:px-10 lg:py-10">
        <NamePrefsProvider>
          <Outlet />
        </NamePrefsProvider>
      </main>
    </div>
  );
}
