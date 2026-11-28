import { isMoney, percentOf, subtractMoney, toUnits } from '../../../utils/money';

/** Live feedback while typing prices: what you make on each unit, or a warning if you'd lose money. */
export function MarginHint({ selling, purchase, unit }: { selling: string; purchase: string; unit?: string }) {
  if (!isMoney(selling) || !isMoney(purchase)) return null;
  const profit = subtractMoney(selling, purchase);
  const per = unit ? ` per ${unit.toLowerCase()}` : '';

  if (toUnits(profit, 2) < 0n) {
    return <p className="-mt-2 text-sm text-brick">Selling below the purchase price: you lose ₹{subtractMoney(purchase, selling)}{per} on every sale.</p>;
  }
  const pct = percentOf(profit, selling);
  return (
    <p className="-mt-2 text-sm text-ink-soft">
      Profit <span className="num">₹{profit}</span>
      {per}
      {pct !== null && <> ({pct}% of the selling price)</>}
    </p>
  );
}
