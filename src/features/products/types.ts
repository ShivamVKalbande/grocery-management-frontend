export type ProductUnit = 'KG' | 'GRAM' | 'LITER' | 'ML' | 'PIECE';
export type ProductStatus = 'ACTIVE' | 'INACTIVE';
export type DiscountType = 'PERCENT' | 'FLAT';

export interface AppliedDiscount {
  id: number;
  type: DiscountType;
  value: string;
  source?: 'OFFER' | 'CUSTOMER'; // CUSTOMER = this signed-in customer's own discount
}

/** "From this quantity, the price per unit is ...". */
export interface PriceTier {
  minQuantity: string;
  unitPrice: string;
}

// Mirrors backend src/modules/products/service.ts's toPublicShape() exactly.
export interface Product {
  id: number;
  categoryId: number | null;
  productCode: string;
  name: string;
  nameHi?: string | null;
  nameMr?: string | null;
  keywords?: string | null; // other words customers use; staff only
  description: string | null;
  unit: ProductUnit;
  mrp: string | null;
  purchasePrice: string | null; // null only on older products added before a purchase price was required
  sellingPrice: string;
  profitPerUnit: string | null;
  marginPercent: string | null;
  effectivePrice: string;
  discountAmount: string;
  appliedDiscount: AppliedDiscount | null;
  priceTiers: PriceTier[];
  minStockThreshold: string;
  sizeLabel?: string | null; // "100 g", "Pack of 4"
  sizeOf?: number | null; // the main product, when this is one of its sizes
  masterProductId?: number | null; // picked from the master list: names follow it (only the admin changes them)
  /** A new price waiting for the older stock to sell out (it starts by itself then). Staff only. */
  waitingPrice?: { sellingPrice: string | null; mrp: string | null; oldStockLeft: string } | null;
  currentStock: string;
  isLowStock: boolean;
  status: ProductStatus;
  isAvailable: boolean;
}

export interface CreateProductInput {
  sizeOf?: number; // adding a size of this product (its name, other names, search words and category are used)
  sizeLabel?: string | null; // "200 g", "Pack of 4"
  mainSizeLabel?: string; // the main product's own size, if it has none yet
  productCode: string;
  name: string;
  nameHi?: string | null;
  nameMr?: string | null;
  keywords?: string | null;
  categoryId?: number | null;
  description?: string | null;
  unit: ProductUnit;
  mrp?: string | null;
  purchasePrice?: string; // left out by staff who may not see costs
  sellingPrice: string;
  minStockThreshold?: string;
  openingStock?: string;
  status?: ProductStatus;
  isAvailable?: boolean;
}

export interface UpdateProductInput {
  sizeLabel?: string | null;
  name?: string;
  nameHi?: string | null;
  nameMr?: string | null;
  keywords?: string | null;
  categoryId?: number | null;
  description?: string | null;
  mrp?: string | null;
  purchasePrice?: string;
  sellingPrice?: string;
  minStockThreshold?: string;
  status?: ProductStatus;
  isAvailable?: boolean;
}

export interface CreateDiscountInput {
  discountType: DiscountType;
  value: string;
}

export interface ProductListFilters {
  page?: number;
  limit?: number;
  categoryId?: number;
  q?: string;
  status?: ProductStatus;
  lowStock?: boolean;
}
