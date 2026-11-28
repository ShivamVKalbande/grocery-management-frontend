import { useState } from 'react';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { categoriesApi } from '../../features/categories/categoriesApi';
import { catalogApi } from '../../features/catalog/catalogApi';
import { customerApi } from '../../features/customer/customerApi';
import { ProductCard } from './components/ProductCard';
import { SearchBar } from './components/SearchBar';

const PAGE = 30;

/**
 * The shop's products straight away: anything on offer first (the shop's offers and this customer's own
 * discounts), then everything in stock, then what's sold out. Searching filters the same list as you type.
 */
export default function CustomerHomePage() {
  const [q, setQ] = useState('');
  const { data: me } = useQuery({ queryKey: ['customer', 'me'], queryFn: customerApi.me });
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list });
  const { data, isLoading, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage } = useInfiniteQuery({
    queryKey: ['catalog', 'home', { q }],
    queryFn: ({ pageParam }) => catalogApi.list({ q: q || undefined, sort: 'offers', page: pageParam, limit: PAGE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });

  const list = data?.pages.flatMap((p) => p.data) ?? [];
  const total = data?.pages[0]?.total ?? 0;
  const onOffer = list.filter((p) => p.appliedDiscount).length;

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="font-display text-4xl font-bold">{me ? `Welcome, ${me.name}` : 'Welcome'}</h1>
        <p className="mt-1 text-ink-soft">What do you need from {me?.shop.name ?? 'the shop'} today?</p>
        <div className="mt-5">
          <SearchBar
            onSearch={(term) => {
              setQ(term);
            }}
          />
        </div>
      </section>

      {!q && categories && categories.length > 0 && (
        <section>
          <h2 className="sr-only">Shop by category</h2>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {categories.map((c) => (
              <Link key={c.id} to={`/app/products?categoryId=${c.id}`} className="shrink-0 rounded-full bg-paper-dim px-4 py-2 font-medium whitespace-nowrap hover:bg-turmeric-tint">
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-bold">{q ? `Results for “${q}”` : 'Products'}</h2>
          <p className="text-sm text-ink-soft" aria-live="polite">
            {isFetching && !isLoading && !isFetchingNextPage
              ? 'Searching…'
              : !q && onOffer > 0
                ? `${onOffer} on offer, shown first`
                : data
                  ? `${total} ${total === 1 ? 'product' : 'products'}`
                  : ''}
          </p>
        </div>
        {isLoading && <p className="mt-3 text-ink-soft">Loading…</p>}
        {!isLoading && list.length === 0 && (
          <p className="mt-3 text-ink-soft">{q ? `Nothing matched “${q}”. Try another word, or the name in Marathi or Hindi.` : 'No products here yet.'}</p>
        )}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
          {list.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        {hasNextPage && (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="border border-ink/30 px-5 py-2.5 font-medium hover:border-ink disabled:opacity-60 rounded-panel"
            >
              {isFetchingNextPage ? 'Loading…' : `Show more (${total - list.length} more)`}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
