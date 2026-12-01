export type OrderStatus = 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'READY_FOR_PICKUP' | 'COMPLETED' | 'CANCELLED';

export interface OrderSummary {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  grandTotal: string;
  mrpSavings?: string; // how much less than the printed MRPs the order cost
  createdAt: string;
  customerName?: string; // present for shop staff only
  assignedTo?: { userId: number; name: string | null } | null; // shop staff only; null = nobody is handling it yet
}

/** One team member and how many open orders they are handling (shop staff only). */
export interface WorkloadRow {
  userId: number;
  name: string;
  role: 'SHOP_OWNER' | 'SHOP_MANAGER' | 'SHOP_STAFF';
  openOrders: number;
  lastAssignedAt: string | null;
  suggested: boolean; // the least busy member; who the next order would go to
}

export interface OrderItem {
  productId: number;
  productName: string;
  productNameHi?: string | null;
  productNameMr?: string | null;
  unit?: string;
  quantity: string;
  unitPrice: string; // what was charged per unit before any discount (the quantity slab's price, if one applied)
  listPrice?: string | null; // the normal price per unit; differs from unitPrice when a quantity slab applied
  mrp?: string | null; // printed MRP per unit when sold
  discount: string;
  discountSource?: 'OFFER' | 'CUSTOMER' | null;
  lineTotal: string;
  priceSteps?: PriceStep[]; // only when old stock at an older price was used first: 1 × ₹80, then 1 × ₹85
}

/** Part of a line sold at one price (old stock sells at its own price until it's gone). */
export interface PriceStep {
  quantity: string;
  unitPrice: string;
  discountPerUnit?: string;
  total: string;
}

export interface QuoteDiscount {
  id: number;
  source: 'OFFER' | 'CUSTOMER';
  type: 'PERCENT' | 'FLAT';
  value: string;
}

export interface QuotedLine {
  productId: number;
  quantity: string;
  problem: null | 'UNAVAILABLE' | 'INSUFFICIENT_STOCK';
  // Absent when problem is UNAVAILABLE.
  name?: string;
  nameHi?: string | null;
  nameMr?: string | null;
  unit?: string;
  mrp?: string | null;
  listPrice?: string;
  unitPrice?: string;
  tierMinQuantity?: string | null;
  discountPerUnit?: string;
  appliedDiscount?: QuoteDiscount | null;
  options?: (QuoteDiscount & { perUnit: string })[]; // every discount that could apply, and what each saves per unit
  subtotal?: string;
  discount?: string;
  total?: string;
  available?: string; // shop staff only
}

export interface Quote {
  lines: QuotedLine[];
  totals: { subtotal: string; discount: string; total: string; mrpSavings?: string };
  canOrder: boolean;
}

export interface OrderPayment {
  method: 'CASH' | 'ONLINE';
  status: 'PENDING' | 'PAID' | 'FAILED';
  channel?: 'UPI' | 'GATEWAY' | null; // online: UPI straight to the shop, or the gateway. Null for cash.
  customerPaidAt?: string | null; // the customer tapped "I have paid" — a hint to check, not proof
  customerRef?: string | null; // UPI reference they typed, if any
  confirmedAt?: string | null;
  confirmedBy?: string | null; // shop staff only
}

export interface OrderDetail {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  subtotal: string;
  discountTotal: string;
  grandTotal: string;
  mrpSavings?: string; // how much less than the printed MRPs the order cost
  createdAt: string;
  payment: OrderPayment | null;
  customer?: { name: string | null; mobile: string | null }; // present for shop staff only (mobile is empty for walk-in customers)
  items: OrderItem[];
  assignedTo?: { userId: number; name: string | null; at: string | null } | null; // shop staff only
}

// The server-enforced forward path; CANCELLED is reachable from PLACED/ACCEPTED only (see backend orders/service.ts).
export const ORDER_STATUS_FLOW: OrderStatus[] = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'COMPLETED'];

// Mirrors backend src/modules/orders/service.ts's ALLOWED_TRANSITIONS exactly — drives which
// action buttons the vendor sees, so we never offer a transition the server would reject.
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY_FOR_PICKUP'],
  READY_FOR_PICKUP: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PLACED: 'Placed',
  ACCEPTED: 'Accept order',
  PREPARING: 'Start preparing',
  READY_FOR_PICKUP: 'Mark ready for pickup',
  COMPLETED: 'Mark completed',
  CANCELLED: 'Cancel order',
};
