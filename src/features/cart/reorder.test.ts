import { describe, expect, it } from 'vitest';
import type { CatalogProduct } from '../catalog/types';
import type { OrderItem } from '../orders/types';
import { planReorder } from './reorder';

const item = (productId: number, productName: string, quantity: string): OrderItem => ({
  productId,
  productName,
  quantity,
  unitPrice: '50.00',
  discount: '0.00',
  lineTotal: '50.00',
});
const product = (id: number, name: string, inStock = true): CatalogProduct => ({
  id,
  categoryId: null,
  name,
  description: null,
  unit: 'KG',
  mrp: null,
  sellingPrice: '60.00',
  effectivePrice: '60.00',
  discountAmount: '0.00',
  appliedDiscount: null,
  inStock,
});

describe('Order again', () => {
  it('copies products and quantities only, using today’s name and unit, and skips what can’t be bought', () => {
    const items = [item(1, 'Sugar', '2.500'), item(2, 'Old Rice', '1.000'), item(3, 'Milk', '2.000')];
    const lookup = new Map<number, CatalogProduct | null>([
      [1, product(1, 'Sugar (loose)')],
      [2, null], // removed or hidden since
      [3, product(3, 'Milk', false)],
    ]);
    const plan = planReorder(items, lookup);
    expect(plan.add).toEqual([{ productId: 1, name: 'Sugar (loose)', unit: 'KG', quantity: '2.500' }]);
    expect(plan.add[0]).not.toHaveProperty('unitPrice'); // no old price is carried over
    expect(plan.skipped).toEqual([
      { name: 'Old Rice', reason: 'gone' },
      { name: 'Milk', reason: 'out_of_stock' },
    ]);
  });
});
