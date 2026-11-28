import { formatQty } from '../../../utils/quantity';
import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { inventoryApi } from '../../../features/inventory/inventoryApi';
import type { Product } from '../../../features/products/types';
import { apiErrorMessage } from '../../../services/apiClient';
import { StockBatches } from './StockBatches';
import { ReasonPicker } from '../../../features/inventory/ReasonPicker';
import { useCanSeeCosts } from '../../../hooks/useCanSeeCosts';

const schema = z
  .object({
    type: z.enum(['PURCHASE', 'SALE', 'ADJUSTMENT', 'DAMAGE', 'EXPIRY', 'RETURN', 'MANUAL_ADD', 'MANUAL_REMOVE']),
    quantity: z.string().regex(/^\d{1,9}(\.\d{1,3})?$/, 'Enter a valid quantity').refine((v) => Number(v) > 0, 'Must be greater than 0'),
    reason: z.string().max(255).optional(),
    direction: z.enum(['ADD', 'REMOVE']).optional(),
    purchasePrice: z.string().trim().optional(),
    sellingPrice: z.string().trim().optional(),
    mrp: z.string().trim().optional(),
    priceStarts: z.enum(['NOW', 'AFTER_OLD_STOCK']),
    costsVisible: z.boolean(), // staff who may not see costs don't enter one
  })
  .refine((v) => v.type !== 'ADJUSTMENT' || !!v.direction, { message: 'Choose a direction for ADJUSTMENT', path: ['direction'] })
  .refine((v) => v.type !== 'PURCHASE' || !v.costsVisible || /^\d{1,8}(\.\d{1,2})?$/.test(v.purchasePrice ?? '') && Number(v.purchasePrice) > 0, {
    message: 'Enter what you paid for each one',
    path: ['purchasePrice'],
  })
  .refine((v) => !v.sellingPrice || (/^\d{1,8}(\.\d{1,2})?$/.test(v.sellingPrice) && Number(v.sellingPrice) > 0), {
    message: 'Enter a valid amount (up to 2 decimals)',
    path: ['sellingPrice'],
  })
  .refine((v) => !v.mrp || (/^\d{1,8}(\.\d{1,2})?$/.test(v.mrp) && Number(v.mrp) > 0), { message: 'Enter a valid amount (up to 2 decimals)', path: ['mrp'] });
type FormValues = z.infer<typeof schema>;

export function AdjustStockModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const queryClient = useQueryClient();
  const costs = useCanSeeCosts();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { type: 'PURCHASE', purchasePrice: product.purchasePrice ?? '', sellingPrice: '', mrp: '', priceStarts: 'NOW', costsVisible: costs } });

  const type = watch('type');
  const direction = watch('direction');
  const reason = watch('reason') ?? '';
  // Which ready-made reasons fit: only ones for stock going out when removing, and so on.
  const reasonDir = ['PURCHASE', 'MANUAL_ADD', 'RETURN'].includes(type)
    ? 'add'
    : ['DAMAGE', 'EXPIRY', 'MANUAL_REMOVE', 'SALE'].includes(type)
      ? 'remove'
      : direction === 'ADD'
        ? 'add'
        : direction === 'REMOVE'
          ? 'remove'
          : 'both';
  // A different kind of change: the reason picked for the old one may not fit, so start again.
  useEffect(() => setValue('reason', ''), [reasonDir, setValue]);
  const newCost = watch('purchasePrice');
  const newSelling = watch('sellingPrice');
  const newMrp = watch('mrp');
  const priceStarts = watch('priceStarts');
  const hasOldStock = Number(product.currentStock) > 0;
  const sellingChanged = !!newSelling && Number(newSelling) > 0 && Number(newSelling) !== Number(product.sellingPrice);
  const mrpChanged = !!newMrp && Number(newMrp) > 0 && Number(newMrp) !== Number(product.mrp ?? 0);
  const priceChanging = type === 'PURCHASE' && (sellingChanged || mrpChanged);
  const costChanged = type === 'PURCHASE' && !!newCost && product.purchasePrice !== null && Number(newCost) !== Number(product.purchasePrice);

  const onSubmit = async (values: FormValues) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { purchasePrice, sellingPrice, mrp, priceStarts: starts, costsVisible, ...rest } = values;
      // The server refuses a price above the MRP; say so here first, in plain words.
      const effMrp = mrp || product.mrp;
      const effSelling = sellingPrice || product.sellingPrice;
      if (values.type === 'PURCHASE' && effMrp && Number(effSelling) > Number(effMrp)) {
        toast.error(`The selling price ₹${effSelling} would be more than the MRP ₹${effMrp}. Change one of them.`);
        return;
      }
      await inventoryApi.adjust(product.id, {
        ...rest,
        // Prices only go with new stock. The selling price changes only if one was typed and it's different.
        ...(values.type === 'PURCHASE' && costs ? { purchasePrice } : {}),
        ...(values.type === 'PURCHASE' && sellingPrice && Number(sellingPrice) !== Number(product.sellingPrice) ? { sellingPrice } : {}),
        ...(values.type === 'PURCHASE' && mrp && Number(mrp) !== Number(product.mrp ?? 0) ? { mrp } : {}),
        ...(priceChanging ? { priceStarts: hasOldStock ? starts : 'NOW' } : {}),
      });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Stock updated');
      onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <Modal title={`Adjust stock — ${product.name}`} onClose={onClose} accent="pen">
      <p className="mb-4 text-sm text-ink-soft">
        Current stock: <span className="num font-medium text-ink">{formatQty(product.currentStock, product.unit)}</span>
      </p>
      <div className="mb-4">
        <StockBatches productId={product.id} unit={product.unit} />
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <Select label="Type" error={errors.type?.message} {...register('type')}>
          <option value="PURCHASE">New stock arrived (purchase)</option>
          <option value="MANUAL_ADD">Manual add</option>
          <option value="RETURN">Return (stock in)</option>
          <option value="SALE">Sale (stock out)</option>
          <option value="DAMAGE">Damage (stock out)</option>
          <option value="EXPIRY">Expiry (stock out)</option>
          <option value="MANUAL_REMOVE">Manual remove</option>
          <option value="ADJUSTMENT">Adjustment (either way)</option>
        </Select>

        {type === 'ADJUSTMENT' && (
          <Select label="Direction" error={errors.direction?.message} {...register('direction')}>
            <option value="">Choose…</option>
            <option value="ADD">Add to stock</option>
            <option value="REMOVE">Remove from stock</option>
          </Select>
        )}

        <FormField label={`Quantity (${product.unit})`} error={errors.quantity?.message} {...register('quantity')} />

        {type === 'PURCHASE' && (
          <>
            {costs ? (
              <FormField
                label={`What you paid for each ${product.unit} (₹)`}
                inputMode="decimal"
                error={errors.purchasePrice?.message}
                {...register('purchasePrice')}
              />
            ) : (
              <p className="text-sm text-ink-soft">Just enter how much came in. The owner or a manager fills in what the shop paid for it.</p>
            )}
            {costChanged && (
              <p className="-mt-2 text-sm text-ink-soft">
                Was ₹{product.purchasePrice}. The stock already on the shelf stays at the price you paid for it; only this new stock is at ₹{newCost}.
              </p>
            )}
            <FormField
              label={`New selling price per ${product.unit} (₹, optional)`}
              placeholder={`Now ₹${product.sellingPrice}. Leave empty to keep it.`}
              inputMode="decimal"
              error={errors.sellingPrice?.message}
              {...register('sellingPrice')}
            />
            <FormField
              label="New MRP on the pack (₹, optional)"
              placeholder={product.mrp ? `Now ₹${product.mrp}. Leave empty to keep it.` : 'Leave empty for loose goods'}
              inputMode="decimal"
              error={errors.mrp?.message}
              {...register('mrp')}
            />
            {priceChanging && hasOldStock && (
              <fieldset className="-mt-1 flex flex-col gap-2 border border-turmeric/40 bg-turmeric-tint/40 p-3 text-sm rounded-panel">
                <legend className="px-1 font-medium">When should the new price start?</legend>
                <label className="flex items-start gap-2">
                  <input type="radio" value="NOW" className="mt-1" {...register('priceStarts')} />
                  <span>
                    <span className="font-medium">Now, for all stock</span>
                    <span className="block text-ink-soft">
                      The {trimStock(product.currentStock)} {product.unit} already on the shelf also sells at ₹{sellingChanged ? newSelling : product.sellingPrice} from now on.
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input type="radio" value="AFTER_OLD_STOCK" className="mt-1" {...register('priceStarts')} />
                  <span>
                    <span className="font-medium">When the old stock is sold out</span>
                    <span className="block text-ink-soft">
                      Customers keep seeing ₹{product.sellingPrice} until the {trimStock(product.currentStock)} {product.unit} on the shelf are sold, then ₹
                      {sellingChanged ? newSelling : product.sellingPrice} starts by itself.
                    </span>
                  </span>
                </label>
              </fieldset>
            )}
            {priceChanging && !hasOldStock && sellingChanged && (
              <p className="-mt-2 text-sm text-turmeric-deep">From now on it sells at ₹{newSelling} instead of ₹{product.sellingPrice}.</p>
            )}
            {priceChanging && hasOldStock && priceStarts === 'AFTER_OLD_STOCK' && (
              <p className="-mt-2 text-xs text-ink-soft">Customers only ever see one price. An order placed now is charged at ₹{product.sellingPrice}.</p>
            )}
          </>
        )}
        <ReasonPicker key={reasonDir} value={reason} direction={reasonDir} onChange={(r) => setValue('reason', r, { shouldDirty: true })} />
        {errors.reason?.message && <p className="-mt-3 text-sm text-brick">{errors.reason.message}</p>}

        <Button type="submit" variant="pen" loading={isSubmitting} className="mt-2">
          Apply
        </Button>
      </form>
    </Modal>
  );
}

const trimStock = (q: string) => (q.includes('.') ? q.replace(/\.?0+$/, '') : q);
