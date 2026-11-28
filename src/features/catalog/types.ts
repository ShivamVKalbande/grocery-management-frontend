import type { AppliedDiscount, PriceTier, ProductUnit } from '../products/types';

// What the backend returns to a CUSTOMER (see toCustomerShape): no cost price, no exact stock.
export interface CatalogProduct {
  id: number;
  categoryId: number | null;
  name: string;
  nameHi?: string | null;
  nameMr?: string | null;
  description: string | null;
  unit: ProductUnit;
  mrp: string | null;
  sellingPrice: string;
  effectivePrice: string;
  discountAmount: string;
  appliedDiscount: AppliedDiscount | null;
  priceTiers?: PriceTier[];
  inStock: boolean;
  sizeLabel?: string | null; // "100 g", "Pack of 4"
  // A product with several sizes: one card. These fields are for the size shown first; `sizes` has each size
  // (its own id, price, MRP, offer and stock). groupId = the main product.
  groupId?: number;
  sizes?: CatalogProduct[];
  stockLeft?: string; // rounded down: whole pieces, one decimal for KG/litre
  fewLeft?: boolean; // at or below the shop's minimum stock
}
