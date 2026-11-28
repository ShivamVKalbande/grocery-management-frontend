import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { Select } from '../../../components/ui/Select';
import { productsApi } from '../../../features/products/productsApi';
import type { Product } from '../../../features/products/types';
import { discountFormSchema, type DiscountFormValues } from '../../../features/products/validation';
import { apiErrorMessage } from '../../../services/apiClient';

/**
 * The API only ever exposes the single currently-best-applying discount on a
 * product (GET /products/:id -> appliedDiscount), plus create/delete-by-id —
 * there's no endpoint to list every discount ever set on a product. So this
 * manages "the current discount", not a history of scheduled discounts.
 */
export function DiscountSection({ product, onChanged }: { product: Product; onChanged: () => void }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DiscountFormValues>({
    resolver: zodResolver(discountFormSchema),
    defaultValues: { discountType: 'PERCENT', value: '' },
  });

  const onSubmit = async (values: DiscountFormValues) => {
    try {
      await productsApi.addDiscount(product.id, values);
      toast.success('Discount applied');
      reset({ discountType: 'PERCENT', value: '' });
      onChanged();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const handleRemove = async () => {
    if (!product.appliedDiscount) return;
    try {
      await productsApi.removeDiscount(product.id, product.appliedDiscount.id);
      toast.success('Discount removed');
      onChanged();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <div>
      <h3 className="font-display text-xl font-bold">Offer for all customers</h3>
      <p className="mt-1 text-sm text-ink-soft">Everyone who buys this gets the offer. A customer who has their own discount gets whichever saves them more, never both.</p>

      {product.appliedDiscount ? (
        <div className="mt-2 flex items-center justify-between border border-turmeric/40 bg-turmeric-tint px-3 py-2 rounded-panel">
          <span className="text-sm">
            {product.appliedDiscount.type === 'PERCENT' ? `${product.appliedDiscount.value.replace(/\.00$/, '')}% off` : `₹${product.appliedDiscount.value} off per ${product.unit}`} for everyone: sells at{' '}
            <span className="num">₹{product.effectivePrice}</span> instead of <span className="num">₹{product.sellingPrice}</span> (effective price)
          </span>
          <button onClick={handleRemove} className="text-sm font-medium text-brick underline underline-offset-2">
            Remove
          </button>
        </div>
      ) : (
        <p className="mt-2 text-sm text-ink-soft">No offer on this product.</p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-4 flex items-end gap-3" noValidate>
        <Select label="Type" className="w-28" error={errors.discountType?.message} {...register('discountType')}>
          <option value="PERCENT">% off</option>
          <option value="FLAT">₹ off per {product.unit}</option>
        </Select>
        <div className="flex-1">
          <FormField label="Value" placeholder="10" error={errors.value?.message} {...register('value')} />
        </div>
        <Button type="submit" variant="pen" loading={isSubmitting}>
          Apply
        </Button>
      </form>
    </div>
  );
}
