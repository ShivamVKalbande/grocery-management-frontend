import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { categoriesApi } from '../../features/categories/categoriesApi';

export default function CategoriesPage() {
  const { data: categories, isLoading } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list });
  return (
    <div>
      <h1 className="font-display text-4xl font-bold">Categories</h1>
      {isLoading && <p className="mt-4 text-ink-soft">Loading…</p>}
      {categories?.length === 0 && <p className="mt-4 text-ink-soft">This shop hasn't added categories yet.</p>}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {categories?.map((c) => (
          <Link key={c.id} to={`/app/products?categoryId=${c.id}`} className="border border-ink/15 bg-turmeric-tint px-5 py-8 font-display text-2xl font-bold hover:border-ink rounded-panel">
            {c.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
