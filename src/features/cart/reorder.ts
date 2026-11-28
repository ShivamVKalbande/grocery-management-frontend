import axios from 'axios';
import { catalogApi } from '../catalog/catalogApi';
import type { CatalogProduct } from '../catalog/types';
import type { OrderItem } from '../orders/types';
import type { CartLine } from './cartSlice';

export interface ReorderPlan {
  /** Lines to put in the cart, with today's product name and unit. */
  add: CartLine[];
  /** Products from the old order that can't be bought right now. */
  skipped: { name: string; reason: 'gone' | 'out_of_stock' }[];
}

/**
 * Works out what "Order again" puts in the cart. Only ids and quantities come from the old order: prices are
 * never copied (the cart always shows today's price, and the server prices the order again at checkout).
 * `lookup` returns the product as the customer can see it now, or null if it's no longer sold.
 */
export function planReorder(items: OrderItem[], lookup: Map<number, CatalogProduct | null>): ReorderPlan {
  const plan: ReorderPlan = { add: [], skipped: [] };
  for (const item of items) {
    const product = lookup.get(item.productId) ?? null;
    if (!product) plan.skipped.push({ name: item.productName, reason: 'gone' });
    else if (!product.inStock) plan.skipped.push({ name: product.name, reason: 'out_of_stock' });
    else plan.add.push({ productId: product.id, name: product.name, unit: product.unit, quantity: item.quantity });
  }
  return plan;
}

/** Looks up each product as the customer sees it today. A 404 means it's hidden or removed: not an error. */
export async function lookupProducts(ids: number[]): Promise<Map<number, CatalogProduct | null>> {
  const unique = [...new Set(ids)];
  const results = await Promise.all(
    unique.map((id) =>
      catalogApi.getOne(id).catch((err: unknown) => {
        if (axios.isAxiosError(err) && err.response?.status === 404) return null;
        throw err;
      })
    )
  );
  return new Map(unique.map((id, i) => [id, results[i]]));
}
