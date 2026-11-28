import { Link, useNavigate } from 'react-router-dom';
import { MrpSavings } from '../../components/MrpSavings';
import { ProductNames } from '../../components/ProductNames';
import { useAppDispatch } from '../../app/hooks';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { QuantityStepper } from '../../components/ui/QuantityStepper';
import { removeFromCart, setQuantity } from '../../features/cart/cartSlice';
import { describeQuotedLine } from '../../features/cart/priceNotes';
import { useCartPricing } from '../../features/cart/useCartPricing';

export default function CartPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { priced, totals, loading, hasProblem, isEmpty } = useCartPricing();

  if (isEmpty) {
    return (
      <div>
        <h1 className="font-display text-4xl font-bold">Your cart</h1>
        <p className="mt-4 text-ink-soft">Nothing here yet.</p>
        <Link to="/app/products" className="mt-3 inline-block font-medium text-turmeric-deep underline underline-offset-2">
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-4xl font-bold">Your cart</h1>

      <div className="mt-6 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
        {priced.map(({ line, quoted, state, total, subtotal, discount }) => (
          <div key={line.productId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
            <div className="min-w-40">
              <ProductNames name={quoted?.name ?? line.name} nameMr={quoted?.nameMr} nameHi={quoted?.nameHi} />
              {state === 'ok' && quoted && <PriceLine quoted={quoted} unit={line.unit} />}
              {state === 'unavailable' && <Badge tone="brick">No longer available</Badge>}
              {state === 'out_of_stock' && <Badge tone="brick">Not enough in stock</Badge>}
              {state === 'loading' && <span className="text-sm text-ink-soft">Checking price…</span>}
            </div>

            <QuantityStepper
              value={line.quantity}
              unit={line.unit}
              onChange={(q) => dispatch(setQuantity({ productId: line.productId, quantity: q }))}
              onRemove={() => dispatch(removeFromCart(line.productId))}
            />

            <div className="w-24 text-right">
              {(state === 'ok' || state === 'loading') && Number(total) > 0 && (
                <>
                  <div className="num font-medium">₹{total}</div>
                  {Number(discount) > 0 && <div className="num text-xs text-ink-soft line-through">₹{subtotal}</div>}
                </>
              )}
              <button className="mt-1 text-sm font-medium text-brick underline underline-offset-2" onClick={() => dispatch(removeFromCart(line.productId))}>
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 ml-auto w-64 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-ink-soft">Subtotal</span>
          <span className="num">₹{totals.subtotal}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-soft">Discount</span>
          <span className="num">−₹{totals.discount}</span>
        </div>
        <div className="flex justify-between border-t border-ink/15 pt-1 text-base font-medium">
          <span>Estimated total</span>
          <span className="num">₹{totals.total}</span>
        </div>
        <MrpSavings amount={totals.mrpSavings} />
        <p className="pt-1 text-xs text-ink-soft">The shop confirms the final amount when you place the order.</p>
      </div>

      {hasProblem && <p className="mt-4 text-sm text-brick">Remove the unavailable items above to continue.</p>}

      <Button variant="turmeric" className="mt-6 w-full sm:w-auto" disabled={loading || hasProblem} onClick={() => navigate('/app/checkout')}>
        Continue to checkout
      </Button>
    </div>
  );
}

function PriceLine({ quoted, unit }: { quoted: NonNullable<ReturnType<typeof useCartPricing>['priced'][number]['quoted']>; unit: string }) {
  const { perUnit, notes } = describeQuotedLine(quoted);
  return (
    <div className="text-sm text-ink-soft">
      <span className="num">₹{perUnit}</span> / {unit}
      {notes.map((n) => (
        <div key={n} className="text-xs text-leaf-deep">
          {n}
        </div>
      ))}
    </div>
  );
}
