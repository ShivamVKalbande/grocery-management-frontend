import { formatQty } from '../../utils/quantity';
import { useState } from 'react';
import { ProductNames } from '../../components/ProductNames';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '../../components/ui/Badge';
import { productsApi } from '../../features/products/productsApi';
import type { Product } from '../../features/products/types';
import { AdjustStockModal } from './inventory/AdjustStockModal';
import { StockHistoryModal } from './inventory/StockHistoryModal';
import { Link } from 'react-router-dom';
import { inventoryApi } from '../../features/inventory/inventoryApi';
import { useCanSeeCosts } from '../../hooks/useCanSeeCosts';

export default function InventoryPage() {
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [adjusting, setAdjusting] = useState<Product | null>(null);
  const [viewingHistory, setViewingHistory] = useState<Product | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['products', 'inventory', { lowStockOnly }],
    queryFn: () => productsApi.list({ lowStock: lowStockOnly || undefined, limit: 100 }),
  });
  const costs = useCanSeeCosts();
  const { data: missingCosts } = useQuery({ queryKey: ['inventory', 'missing-costs', 'count'], queryFn: inventoryApi.missingCostCount, enabled: costs });

  return (
    <div>
      <h1 className="font-display text-4xl font-bold">Inventory</h1>
      <p className="mt-2 text-ink-soft">Current stock across all products, with every adjustment logged.</p>
      {!!missingCosts && (
        <div className="mt-4 border-l-4 border-turmeric bg-turmeric/10 px-4 py-3 text-sm">
          {missingCosts === 1 ? '1 delivery was' : `${missingCosts} deliveries were`} recorded without a purchase price, so profit on them isn’t known yet.{' '}
          <Link to="/vendor/costs" className="font-medium underline">
            Fill in the costs
          </Link>
        </div>
      )}

      <label className="mt-6 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={lowStockOnly} onChange={(e) => setLowStockOnly(e.target.checked)} />
        Low stock only
      </label>

      <div className="mt-4 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Product</th>
              <th className="px-4 py-2 font-medium">Current stock</th>
              <th className="px-4 py-2 font-medium">Threshold</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {isLoading && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-ink-soft">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && data?.data.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-ink-soft">
                  Nothing to show.
                </td>
              </tr>
            )}
            {data?.data.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <ProductNames name={p.name} size={p.sizeLabel} nameMr={p.nameMr} nameHi={p.nameHi} />
                  <div className="text-ink-soft">{p.unit}</div>
                </td>
                <td className="px-4 py-3">
                  <span className="num">{formatQty(p.currentStock, p.unit)}</span>
                  {p.isLowStock && (
                    <span className="ml-2">
                      <Badge tone="brick">Low</Badge>
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 num text-ink-soft">{formatQty(p.minStockThreshold, p.unit)}</td>
                <td className="px-4 py-3 text-right">
                  <button className="link" onClick={() => setAdjusting(p)}>
                    Adjust
                  </button>
                  <button className="ml-4 font-medium text-ink-soft underline underline-offset-2" onClick={() => setViewingHistory(p)}>
                    History
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {adjusting && <AdjustStockModal product={adjusting} onClose={() => setAdjusting(null)} />}
      {viewingHistory && <StockHistoryModal product={viewingHistory} onClose={() => setViewingHistory(null)} />}
    </div>
  );
}
