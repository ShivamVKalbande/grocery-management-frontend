import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { categoriesApi } from '../../features/categories/categoriesApi';
import { catalogApi } from '../../features/catalog/catalogApi';
import { ProductCard } from './components/ProductCard';
import { SearchBar } from './components/SearchBar';

export default function CustomerProductsPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const categoryId = params.get('categoryId') ?? '';

  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list });
  const { data, isLoading, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage } = useInfiniteQuery({
    queryKey: ['catalog', { q, categoryId }],
    queryFn: ({ pageParam }) => catalogApi.list({ q: q || undefined, categoryId: categoryId ? Number(categoryId) : undefined, page: pageParam, limit: 48 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    placeholderData: keepPreviousData, // keep showing the last results while the next search loads (no flicker while typing)
  });
  const list = data?.pages.flatMap((p) => p.data) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  const update = (next: Record<string, string>) => {
    const merged = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) (v ? merged.set(k, v) : merged.delete(k));
    setParams(merged, { replace: true }); // typing shouldn't fill the Back button with every search
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-4xl font-bold">Products</h1>
      <SearchBar initial={q} onSearch={(term) => update({ q: term })} />

      <div className="flex flex-wrap gap-2">
        <button onClick={() => update({ categoryId: '' })} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${!categoryId ? 'border-turmeric bg-turmeric' : 'border-transparent bg-paper-dim hover:bg-turmeric-tint'}`}>
          All
        </button>
        {categories?.map((c) => (
          <button
            key={c.id}
            onClick={() => update({ categoryId: String(c.id) })}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${categoryId === String(c.id) ? 'border-turmeric bg-turmeric' : 'border-transparent bg-paper-dim hover:bg-turmeric-tint'}`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-ink-soft">Loading…</p>}
      {!isLoading && data && (
        <p className="-mt-3 text-sm text-ink-soft" aria-live="polite">
          {isFetching && !isFetchingNextPage ? 'Searching…' : q ? `${total} found for “${q}”` : `${total} products`}
        </p>
      )}
      {!isLoading && list.length === 0 && (
        <p className="text-ink-soft">{q ? `Nothing matched “${q}”.` : 'No products here yet.'}</p>
      )}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
        {list.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {hasNextPage && (
        <div className="text-center">
          <button type="button" onClick={() => fetchNextPage()} disabled={isFetchingNextPage} className="border border-ink/30 px-5 py-2.5 font-medium hover:border-ink disabled:opacity-60 rounded-panel">
            {isFetchingNextPage ? 'Loading…' : `Show more (${total - list.length} more)`}
          </button>
        </div>
      )}
    </div>
  );
}
