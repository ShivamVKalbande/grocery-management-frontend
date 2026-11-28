import { subtractMoney } from '../utils/money';

/**
 * Our price, with the printed MRP struck through and what the customer saves:
 * "₹58.00 / PIECE · MRP ₹62.00 · Save ₹4.00 (6%)". Without an MRP (loose goods) and with a discount, the normal
 * price is struck through instead. Nothing extra when there's nothing to compare with.
 */
export function PriceWithMrp({ price, mrp, normal, unit, size = 'lg' }: { price: string; mrp?: string | null; normal?: string; unit: string; size?: 'lg' | 'sm' }) {
  const compare = mrp && Number(mrp) > Number(price) ? mrp : normal && Number(normal) > Number(price) ? normal : null;
  const save = compare ? subtractMoney(compare, price) : null;
  const pct = compare && save ? Math.round((Number(save) / Number(compare)) * 100) : 0;
  return (
    <div>
      <span className={`num ${size === 'lg' ? 'font-display text-[1.625rem] leading-none font-bold' : 'font-semibold'}`}>₹{price}</span>
      <span className="text-sm text-ink-soft"> / {unit}</span>
      {compare && (
        <div className={`text-sm ${size === 'lg' ? 'mt-1' : ''}`}>
          <span className="num text-ink-soft line-through">
            {compare === mrp ? 'MRP ' : ''}₹{compare}
          </span>
          <span className="num ml-2 font-medium text-leaf-deep">
            Save ₹{save}
            {pct > 0 ? ` (${pct}%)` : ''}
          </span>
        </div>
      )}
      {mrp && !compare && <div className="num text-sm text-ink-soft">MRP ₹{mrp}</div>}
    </div>
  );
}
