import { VoiceSearchButton } from '../../features/voice/VoiceSearchButton';
import { formatQty } from '../../utils/quantity';
import { useCanSeeCosts } from '../../hooks/useCanSeeCosts';
import { useState } from 'react';
import { ProductNames } from '../../components/ProductNames';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { categoriesApi } from '../../features/categories/categoriesApi';
import { productsApi } from '../../features/products/productsApi';
import type { Product } from '../../features/products/types';
import { apiErrorMessage } from '../../services/apiClient';
import { ProductFormModal } from './products/ProductFormModal';
import { ImportProductsModal } from './products/ImportProductsModal';
import { AddSizeModal } from './products/AddSizeModal';
import { saveBlob } from '../../features/products/importTypes';
import { useAuth } from '../../hooks/useAuth';

export default function ProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null | 'new'>(null);
  const [importing, setImporting] = useState(false);
  const [addingSizeTo, setAddingSizeTo] = useState<Product | null>(null);
  const { user } = useAuth();
  // Import / export can change every product at once: owner and manager only (the server enforces it too).
  const canBulk = user?.role === 'SHOP_OWNER' || user?.role === 'SHOP_MANAGER';
  const costs = useCanSeeCosts();
  const exportAll = async () => {
    try {
      saveBlob(await productsApi.exportCsv(), `products-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list });

  const { data, isLoading } = useQuery({
    queryKey: ['products', { search, categoryId, lowStockOnly }],
    queryFn: () =>
      productsApi.list({
        q: search || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        lowStock: lowStockOnly || undefined,
        limit: 50,
      }),
  });

  const removeMutation = useMutation({
    mutationFn: productsApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Product removed');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-bold">Products</h1>
          <Link to="/vendor/categories" className="text-sm link">
            Manage categories
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {canBulk && (
            <>
              <Button variant="outline" onClick={exportAll}>
                Export CSV
              </Button>
              <Button variant="outline" onClick={() => setImporting(true)}>
                Import CSV
              </Button>
            </>
          )}
          <Link to="/vendor/products/master" className="inline-flex h-11 items-center rounded-control bg-pen px-5 font-semibold text-paper hover:bg-pen-deep">
            Add from master list
          </Link>
          <Button variant="outline" onClick={() => setEditingProduct('new')}>Add my own product</Button>
        </div>
      </div>
      {importing && <ImportProductsModal onClose={() => setImporting(false)} />}

      <div className="mt-6 flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-ink-soft" htmlFor="search">
            Search
          </label>
          <div className="flex gap-2">
            <input
              id="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or code"
              className="field"
            />
            <VoiceSearchButton onTerm={setSearch} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-ink-soft" htmlFor="category-filter">
            Category
          </label>
          <select
            id="category-filter"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="field"
          >
            <option value="">All</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={lowStockOnly} onChange={(e) => setLowStockOnly(e.target.checked)} />
          Low stock only
        </label>
      </div>

      <div className="mt-6 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Product</th>
              <th className="px-4 py-2 font-medium">Price</th>
              {costs && <th className="px-4 py-2 font-medium">Cost · margin</th>}
              <th className="px-4 py-2 font-medium">Stock</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {isLoading && (
              <tr>
                <td colSpan={costs ? 6 : 5} className="px-4 py-6 text-center text-ink-soft">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && data?.data.length === 0 && (
              <tr>
                <td colSpan={costs ? 6 : 5} className="px-4 py-6 text-center text-ink-soft">
                  No products match.
                </td>
              </tr>
            )}
            {data?.data.map((p) => (
              <tr key={p.id} className={p.sizeOf != null ? 'bg-paper-dim/40' : ''}>
                <td className={`px-4 py-3 ${p.sizeOf != null ? 'pl-9' : ''}`}>
                  {p.sizeOf != null ? (
                    // One size of the product above: just the size; names come from the main product.
                    <ProductNames name={`↳ ${p.name}`} size={p.sizeLabel} />
                  ) : (
                    <ProductNames name={p.name} size={p.sizeLabel} nameMr={p.nameMr} nameHi={p.nameHi} />
                  )}
                  <div className="text-ink-soft">
                    <span className="num">{p.productCode}</span> · {p.unit}
                  </div>
                  {p.sizeOf == null && (
                    <button className="mt-1 text-sm link" onClick={() => setAddingSizeTo(p)}>
                      + Add size
                    </button>
                  )}
                </td>
                <td className="px-4 py-3 num">
                  {p.appliedDiscount ? (
                    <>
                      <span className="text-ink-soft line-through">₹{p.sellingPrice}</span> ₹{p.effectivePrice}
                    </>
                  ) : (
                    <>₹{p.sellingPrice}</>
                  )}
                  <div className="text-xs text-ink-soft">{p.mrp ? `MRP ₹${p.mrp}` : 'No MRP (loose)'}</div>
                  {p.waitingPrice && (
                    <div className="text-xs text-turmeric-deep">
                      Next ₹{p.waitingPrice.sellingPrice ?? p.sellingPrice}
                      {p.waitingPrice.mrp ? ` (MRP ₹${p.waitingPrice.mrp})` : ''} after {p.waitingPrice.oldStockLeft.replace(/\.?0+$/, '')} old {p.unit} sold
                    </div>
                  )}
                </td>
                {costs && <td className="px-4 py-3 num">
                  {p.purchasePrice === null ? (
                    <Badge tone="brick">No purchase price</Badge>
                  ) : (
                    <>
                      ₹{p.purchasePrice}
                      <span className={p.profitPerUnit !== null && p.profitPerUnit.startsWith('-') ? 'text-brick' : 'text-ink-soft'}> · {p.marginPercent ?? '—'}%</span>
                    </>
                  )}
                </td>}
                <td className="px-4 py-3">
                  <span className="num">{formatQty(p.currentStock, p.unit)}</span>
                  {p.isLowStock && (
                    <span className="ml-2">
                      <Badge tone="brick">Low</Badge>
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={p.status === 'ACTIVE' ? 'leaf' : 'neutral'}>{p.status}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <button className="link" onClick={() => setEditingProduct(p)}>
                    Edit
                  </button>
                  <button
                    className="ml-4 font-medium text-brick underline underline-offset-2"
                    onClick={() => {
                      if (confirm(`Remove "${p.name}${p.sizeLabel ? ` ${p.sizeLabel}` : ''}"?`)) removeMutation.mutate(p.id);
                    }}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {addingSizeTo && <AddSizeModal main={addingSizeTo} onClose={() => setAddingSizeTo(null)} />}
      {editingProduct && (
        <ProductFormModal
          product={editingProduct === 'new' ? null : editingProduct}
          categories={categories ?? []}
          onClose={() => setEditingProduct(null)}
        />
      )}
    </div>
  );
}
