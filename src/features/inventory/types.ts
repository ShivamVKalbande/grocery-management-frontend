export type StockTransactionType = 'PURCHASE' | 'SALE' | 'ADJUSTMENT' | 'DAMAGE' | 'EXPIRY' | 'RETURN' | 'MANUAL_ADD' | 'MANUAL_REMOVE';

export interface InventoryStatus {
  productId: number;
  name: string;
  currentStock: string;
  minStockThreshold: string;
  isLowStock: boolean;
  batches?: StockBatch[];
  costsHidden?: boolean; // staff who may not see purchase prices
}

/** Stock that came in without a purchase price, waiting for the owner or a manager to fill it in. */
export interface MissingCost {
  batchId: number;
  productId: number;
  name: string;
  sizeLabel: string | null;
  unit: string;
  lastPurchasePrice: string | null;
  quantityReceived: string;
  quantityLeft: string;
  source: StockBatch['source'];
  note: string | null;
  receivedAt: string;
  recordedBy: string | null;
}

/** Stock on the shelf from one delivery, at the price it was bought at. The first one is sold next. */
export interface StockBatch {
  id: number;
  quantityReceived: string;
  quantityLeft: string;
  purchasePrice: string | null;
  sellingPrice?: string | null; // what this batch sells at
  source: 'OPENING' | 'PURCHASE' | 'ADD' | 'RETURN' | 'CANCELLED_ORDER' | 'EXISTING';
  note: string | null;
  receivedAt: string;
}

export interface LowStockItem {
  productId: number;
  name: string;
  currentStock: string;
  minStockThreshold: string;
}

export interface StockTransaction {
  id: number;
  type: StockTransactionType;
  quantity: string;
  balanceAfter: string;
  reason: string | null;
  createdBy: number | null;
  createdAt: string;
}

export interface AdjustStockInput {
  type: StockTransactionType;
  quantity: string;
  reason?: string;
  direction?: 'ADD' | 'REMOVE'; // required when type === 'ADJUSTMENT'
  // New stock (PURCHASE) only: what this delivery cost per unit, and a new selling price that starts now.
  purchasePrice?: string;
  sellingPrice?: string;
  mrp?: string;
  // With a new selling price / MRP: change it now for everything, or start it when the stock already on the shelf is sold out.
  priceStarts?: 'NOW' | 'AFTER_OLD_STOCK';
}

export interface StockCountResult {
  changed: { productId: number; name: string; before: string; after: string; change: string }[];
  unchanged: number;
}
