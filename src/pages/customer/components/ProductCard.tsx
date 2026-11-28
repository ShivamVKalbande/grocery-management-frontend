import { useState } from 'react';
import toast from 'react-hot-toast';
import { ProductNames } from '../../../components/ProductNames';
import { PriceWithMrp } from '../../../components/PriceWithMrp';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { QuantityStepper } from '../../../components/ui/QuantityStepper';
import { addToCart, removeFromCart, setQuantity } from '../../../features/cart/cartSlice';
import type { CatalogProduct } from '../../../features/catalog/types';

const trimQty = (q: string) => q.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');

/** One product card. A product with several sizes (Lux 100 g / 200 g / Pack of 4) has a button per size. */
export function ProductCard({ product: card }: { product: CatalogProduct }) {
  const dispatch = useAppDispatch();
  const sizes = card.sizes && card.sizes.length > 1 ? card.sizes : null;
  const [sizeId, setSizeId] = useState(card.id);
  const product = sizes?.find((s) => s.id === sizeId) ?? card; // everything below is about the chosen size
  const cartName = product.sizeLabel ? `${card.name} ${product.sizeLabel}` : card.name;
  const line = useAppSelector((s) => s.cart.lines.find((l) => l.productId === product.id));
  const discounted = !!product.appliedDiscount;
  const personal = product.appliedDiscount?.source === 'CUSTOMER'; // this customer's own discount, not a shop-wide offer
  const tiers = product.priceTiers ?? [];

  const stock = product.inStock && product.stockLeft && (
    <span className={product.fewLeft ? 'font-medium text-brick' : 'text-ink-soft'}>
      {product.fewLeft ? 'Only ' : ''}
      <span className="num">{product.stockLeft}</span> {product.unit === 'PIECE' ? '' : `${product.unit} `}left
    </span>
  );

  // A compact row, so 5–6 products fit on a phone screen: names and price on the left, Add on the right.
  return (
    <article className={`rounded-panel border border-ink/15 p-3 sm:p-4 ${product.inStock || sizes ? 'bg-paper' : 'bg-paper-dim/60'}`}>
      <div className="flex items-start justify-between gap-2">
        <ProductNames
          as="h3"
          className="min-w-0 font-display text-[1.125rem] leading-snug font-bold"
          name={card.name}
          size={sizes ? null : product.sizeLabel}
          nameMr={card.nameMr}
          nameHi={card.nameHi}
        />
        {discounted && (
          <Badge tone={personal ? 'leaf' : 'brick'}>
            {personal ? 'Your price: ' : ''}
            {product.appliedDiscount!.type === 'PERCENT' ? `${Number(product.appliedDiscount!.value)}% off` : `₹${Number(product.appliedDiscount!.value)} off`}
          </Badge>
        )}
      </div>
      {card.description && <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{card.description}</p>}

      {sizes && (
        <div role="radiogroup" aria-label={`Size of ${card.name}`} className="mt-2 flex flex-wrap gap-1.5">
          {sizes.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={s.id === product.id}
              onClick={() => setSizeId(s.id)}
              className={`min-h-9 rounded-control border px-2.5 py-1 text-sm font-medium ${
                s.id === product.id ? 'border-ink bg-ink text-paper' : 'border-ink/25 hover:border-ink/60'
              } ${s.inStock ? '' : 'line-through opacity-60'}`}
            >
              {s.sizeLabel}
              {s.appliedDiscount && s.id !== product.id && <span className="ml-1 text-brick">•</span>}
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <PriceWithMrp price={product.effectivePrice} mrp={product.mrp} normal={product.sellingPrice} unit={product.unit} size="sm" />
          {tiers.length > 0 && (
            <ul className="mt-0.5 text-sm text-leaf-deep" aria-label="Price by quantity">
              {tiers.map((t) => (
                <li key={t.minQuantity}>
                  Buy {trimQty(t.minQuantity)} {product.unit} or more: <span className="num">₹{t.unitPrice}</span> / {product.unit}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          {!product.inStock ? (
            <Badge tone="neutral">Out of stock</Badge>
          ) : line ? (
            <QuantityStepper
              value={line.quantity}
              unit={product.unit}
              onChange={(q) => dispatch(setQuantity({ productId: product.id, quantity: q }))}
              onRemove={() => dispatch(removeFromCart(product.id))}
            />
          ) : (
            <Button
              variant="turmeric"
              className="min-w-20 px-4"
              aria-label="Add to cart"
              onClick={() => {
                dispatch(addToCart({ productId: product.id, name: cartName, unit: product.unit, quantity: '1' }));
                toast.success(`${cartName} added to cart`);
              }}
            >
              Add
            </Button>
          )}
          {stock && <p className="text-sm">{stock}</p>}
        </div>
      </div>
    </article>
  );
}
