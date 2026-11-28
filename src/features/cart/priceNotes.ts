import { subtractMoney } from '../../utils/money';
import type { QuotedLine } from '../orders/types';

const trimQty = (q: string) => q.replace(/\.?0+$/, '');

export const discountLabel = (d: { type: 'PERCENT' | 'FLAT'; value: string }, unit?: string) =>
  d.type === 'PERCENT' ? `${d.value.replace(/\.00$/, '')}% off` : `₹${d.value} off${unit ? ` per ${unit}` : ''}`;

/** "1 × ₹80.00 + 1 × ₹85.00": a line that uses old stock at its own price first. Prices after any discount. */
export function stepsText(steps: { quantity: string; unitPrice: string; discountPerUnit?: string }[]): string {
  return steps.map((s) => `${trimQty(s.quantity)} × ₹${subtractMoney(s.unitPrice, s.discountPerUnit ?? '0.00')}`).join(' + ');
}

/** What a priced line costs per unit after everything, and the short notes that explain why. */
export function describeQuotedLine(l: QuotedLine, customerWord = 'Your discount'): { perUnit: string; notes: string[] } {
  if (!l.unitPrice) return { perUnit: '', notes: [] };
  const notes: string[] = [];
  if (l.tierMinQuantity && l.listPrice && l.listPrice !== l.unitPrice) {
    notes.push(`Price for ${trimQty(l.tierMinQuantity)} ${l.unit} or more (normally ₹${l.listPrice})`);
  }
  if (l.appliedDiscount) {
    notes.push(`${l.appliedDiscount.source === 'CUSTOMER' ? customerWord : 'Offer'}: ${discountLabel(l.appliedDiscount, l.unit)}`);
  }
  return { perUnit: subtractMoney(l.unitPrice, l.discountPerUnit ?? '0.00'), notes };
}
