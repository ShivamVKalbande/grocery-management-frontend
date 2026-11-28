import { useState, type ComponentProps, type ReactNode } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import toast from 'react-hot-toast';
import { ProductNames } from '../../../components/ProductNames';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { Modal, ModalFooter } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import type { Category } from '../../../features/categories/types';
import { productsApi } from '../../../features/products/productsApi';
import type { Product } from '../../../features/products/types';
import {
  createProductFormSchema,
  createProductFormSchemaNoCost,
  editProductFormSchema,
  editProductFormSchemaNoCost,
  type CreateProductFormValues,
  type EditProductFormValues,
} from '../../../features/products/validation';
import { apiErrorMessage } from '../../../services/apiClient';
import { DiscountSection } from './DiscountSection';
import { PriceTiersSection } from './PriceTiersSection';
import { PriceCheck } from '../../../components/PriceCheck';
import { MarginHint } from './MarginHint';
import { useCanSeeCosts } from '../../../hooks/useCanSeeCosts';

/** Shown to staff who may not see purchase prices, where the purchase price box would be. */
export function CostLeftToOwner() {
  return <p className="text-sm text-ink-soft">The owner or a manager fills in the purchase price (what the shop pays) — you don’t need it.</p>;
}

interface ProductFormModalProps {
  product: Product | null; // null = create mode
  categories: Category[];
  onClose: () => void;
}

export function ProductFormModal({ product, categories, onClose }: ProductFormModalProps) {
  const queryClient = useQueryClient();
  const isEdit = !!product;
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] }); // product counts change too
  };

  // Keep the product live while the window is open: a discount or quantity price saved here must show up here.
  const { data: live } = useQuery({
    queryKey: ['products', 'one', product?.id],
    queryFn: () => productsApi.getOne(product!.id),
    enabled: isEdit,
    initialData: product ?? undefined,
  });

  return (
    <Modal title={isEdit ? `Edit ${product!.name}` : 'Add product'} onClose={onClose} accent="pen" size="xl">
      {isEdit ? (
        <EditForm
          // Refill the boxes when the price changes underneath (e.g. "Start it now"), so saving can't put the old price back.
          key={`${(live ?? product!).sellingPrice}|${(live ?? product!).mrp}`}
          product={live ?? product!}
          categories={categories}
          onDone={() => { invalidate(); onClose(); }}
          onSaved={invalidate}
        />
      ) : (
        <CreateForm categories={categories} onDone={() => { invalidate(); onClose(); }} />
      )}
    </Modal>
  );
}

function CreateForm({ categories, onDone }: { categories: Category[]; onDone: () => void }) {
  const costs = useCanSeeCosts();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateProductFormValues>({
    resolver: zodResolver((costs ? createProductFormSchema : createProductFormSchemaNoCost) as typeof createProductFormSchema),
    defaultValues: { minStockThreshold: '0', openingStock: '0', unit: 'KG', nameHi: '', nameMr: '', keywords: '', mrp: '' },
  });

  const onSubmit = async (values: CreateProductFormValues) => {
    try {
      await productsApi.create({
        productCode: values.productCode,
        name: values.name,
        nameHi: values.nameHi || null,
        nameMr: values.nameMr || null,
        keywords: values.keywords || null,
        categoryId: values.categoryId ? Number(values.categoryId) : null,
        unit: values.unit,
        mrp: values.mrp || null,
        ...(costs ? { purchasePrice: values.purchasePrice } : {}),
        sellingPrice: values.sellingPrice,
        minStockThreshold: values.minStockThreshold,
        openingStock: values.openingStock,
      });
      toast.success('Product added');
      onDone();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
      <Group title="Product">
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Product code" placeholder="e.g. SUGAR-1KG" error={errors.productCode?.message} {...register('productCode')} />
          <Select label="Unit" error={errors.unit?.message} {...register('unit')}>
            <option value="KG">KG</option>
            <option value="GRAM">GRAM</option>
            <option value="LITER">LITER</option>
            <option value="ML">ML</option>
            <option value="PIECE">PIECE</option>
          </Select>
          <CategorySelect categories={categories} label="Category (optional)" error={errors.categoryId?.message} {...register('categoryId')} />
        </div>
      </Group>

      <Group title="Names">
        <FormField label="Name (English)" placeholder="e.g. Sugar" error={errors.name?.message} {...register('name')} />
        <OtherNames register={register} errors={errors} />
      </Group>

      <Group title="Price">
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="MRP (₹) — printed on the pack" placeholder="Empty for loose goods" error={errors.mrp?.message} {...register('mrp')} />
          {costs && <FormField label="Purchase price (₹) — what you pay for it" placeholder="40.00" error={errors.purchasePrice?.message} {...register('purchasePrice')} />}
          <FormField label="Selling price (₹)" placeholder="50.00" error={errors.sellingPrice?.message} {...register('sellingPrice')} />
        </div>
        <MrpHint mrp={watch('mrp') ?? ''} selling={watch('sellingPrice') ?? ''} />
        {costs ? <MarginHint selling={watch('sellingPrice') ?? ''} purchase={watch('purchasePrice') ?? ''} unit={watch('unit')} /> : <CostLeftToOwner />}
      </Group>

      <Group title="Stock">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Opening stock" error={errors.openingStock?.message} {...register('openingStock')} />
          <FormField label="Minimum stock threshold" error={errors.minStockThreshold?.message} {...register('minStockThreshold')} />
        </div>
      </Group>

      <ModalFooter>
        <Button type="submit" variant="pen" loading={isSubmitting} className="w-full sm:w-auto">
          Add product
        </Button>
      </ModalFooter>
    </form>
  );
}

function EditForm({
  product,
  categories,
  onDone,
  onSaved,
}: {
  product: Product;
  categories: Category[];
  onDone: () => void;
  onSaved: () => void;
}) {
  const [tab, setTab] = useState<'details' | 'prices'>('details');
  const costs = useCanSeeCosts();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EditProductFormValues>({
    resolver: zodResolver((costs ? editProductFormSchema : editProductFormSchemaNoCost) as typeof editProductFormSchema),
    defaultValues: {
      name: product.name,
      nameHi: product.nameHi ?? '',
      nameMr: product.nameMr ?? '',
      keywords: product.keywords ?? '',
      sizeLabel: product.sizeLabel ?? '',
      mrp: product.mrp ?? '',
      categoryId: product.categoryId ? String(product.categoryId) : '',
      purchasePrice: product.purchasePrice ?? '',
      sellingPrice: product.sellingPrice,
      minStockThreshold: product.minStockThreshold,
      status: product.status,
      isAvailable: product.isAvailable,
    },
  });

  const onSubmit = async (values: EditProductFormValues) => {
    try {
      const isSize = product.sizeOf != null;
      await productsApi.update(product.id, {
        // A size takes these from its main product; only send them for a main product.
        ...(isSize
          ? {}
          : {
              name: values.name,
              nameHi: values.nameHi || null,
              nameMr: values.nameMr || null,
              keywords: values.keywords || null,
              categoryId: values.categoryId ? Number(values.categoryId) : null,
            }),
        ...((values.sizeLabel ?? '') !== (product.sizeLabel ?? '') ? { sizeLabel: values.sizeLabel || null } : {}),
        mrp: values.mrp || null,
        ...(costs ? { purchasePrice: values.purchasePrice } : {}),
        sellingPrice: values.sellingPrice,
        minStockThreshold: values.minStockThreshold,
        status: values.status,
        isAvailable: values.isAvailable,
      });
      toast.success('Product updated');
      onDone();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <div>
      {product.waitingPrice && <WaitingPriceNotice product={product} onChanged={onSaved} />}
      <div role="tablist" aria-label="Product sections" className="-mt-1 mb-5 flex gap-1 border-b border-ink/10">
        {(
          [
            ['details', 'Details'],
            ['prices', 'Quantity prices & offer'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === key ? 'border-pen text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'details' && (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6" noValidate>
          <p className="text-sm text-ink-soft">
            Code <span className="num">{product.productCode}</span> &middot; Unit {product.unit} — fixed after creation
          </p>

          {product.masterProductId != null ? (
            <Group title="Names">
              <ProductNames name={product.name} size={product.sizeLabel} nameMr={product.nameMr} nameHi={product.nameHi} />
              <p className="text-sm text-ink-soft">
                From the master product list: the names, size and search words are the same in every shop. To correct them, ask the platform admin.
              </p>
            </Group>
          ) : product.sizeOf != null ? (
            <Group title="Size">
              <p className="text-sm text-ink-soft">
                This is one size of <span className="font-medium text-ink">{product.name}</span>. Its names, search words and category are the main
                product’s — change them there.
              </p>
              <FormField label="Size (e.g. 200 g, Pack of 4)" error={errors.sizeLabel?.message} {...register('sizeLabel')} />
            </Group>
          ) : (
            <Group title="Names">
              <FormField label="Name (English)" error={errors.name?.message} {...register('name')} />
              <OtherNames register={register} errors={errors} />
              <FormField
                label="Size (optional, e.g. 100 g)"
                placeholder="Only needed if you sell other sizes too"
                error={errors.sizeLabel?.message}
                {...register('sizeLabel')}
              />
            </Group>
          )}

          <Group title="Price">
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="MRP (₹) — printed on the pack" placeholder="Empty for loose goods" error={errors.mrp?.message} {...register('mrp')} />
              {costs && <FormField label="Purchase price (₹) — what you pay for it" error={errors.purchasePrice?.message} {...register('purchasePrice')} />}
              <div>
                <FormField label="Selling price (₹)" error={errors.sellingPrice?.message} {...register('sellingPrice')} />
                <p className="mt-1 text-xs text-ink-soft">Changing it here changes the price now, for all stock.</p>
              </div>
            </div>
            <MrpHint mrp={watch('mrp') ?? ''} selling={watch('sellingPrice') ?? ''} />
            {costs && <MarginHint selling={watch('sellingPrice') ?? ''} purchase={watch('purchasePrice') ?? ''} unit={product.unit} />}
          </Group>

          <Group title="Shop settings">
            <div className="grid gap-4 sm:grid-cols-3">
              {product.sizeOf == null && <CategorySelect categories={categories} label="Category" error={errors.categoryId?.message} {...register('categoryId')} />}
              <FormField label="Minimum stock threshold" error={errors.minStockThreshold?.message} {...register('minStockThreshold')} />
              <Select label="Status" error={errors.status?.message} {...register('status')}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('isAvailable')} />
              Available to customers
            </label>
          </Group>

          <ModalFooter>
            <Button type="submit" variant="pen" loading={isSubmitting} className="w-full sm:w-auto">
              Save changes
            </Button>
          </ModalFooter>
        </form>
      )}

      {tab === 'prices' && (
        <div className="flex flex-col gap-6">
          <PriceTiersSection product={product} onChanged={onSaved} />
          <div className="border-t border-ink/10 pt-5">
            <DiscountSection product={product} onChanged={onSaved} />
          </div>
          <PriceCheck product={product} />
        </div>
      )}
    </div>
  );
}

/** A titled group of fields, so a long form reads as a few short parts. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-3 font-display text-xl font-bold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}

function CategorySelect({ categories, ...props }: { categories: Category[]; label: string; error?: string } & ComponentProps<typeof Select>) {
  return (
    <Select {...props}>
      <option value="">No category</option>
      {categories.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </Select>
  );
}

/** Hindi and Marathi names and other search words. Shown to customers (names) and used by search and voice search. */
function OtherNames({
  register,
  errors,
}: {
  register: UseFormRegister<CreateProductFormValues> | UseFormRegister<EditProductFormValues>;
  errors: FieldErrors<CreateProductFormValues> | FieldErrors<EditProductFormValues>;
}) {
  const reg = register as UseFormRegister<EditProductFormValues>;
  const err = errors as FieldErrors<EditProductFormValues>;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="नाव मराठीत · Name in Marathi (optional)" placeholder="उदा. साखर" lang="mr" error={err.nameMr?.message} {...reg('nameMr')} />
        <FormField label="हिंदी में नाम · Name in Hindi (optional)" placeholder="जैसे चीनी" lang="hi" error={err.nameHi?.message} {...reg('nameHi')} />
      </div>
      <FormField
        label="Other words customers use (optional)"
        placeholder="e.g. cheeni, sakhar, शक्कर"
        error={err.keywords?.message}
        {...reg('keywords')}
      />
      <p className="-mt-2 text-xs text-ink-soft">
        Separate with commas. Typing or saying any of these words, or any of the names, finds this product. Customers see the names, not these words.
      </p>
    </>
  );
}

/** "Customers see MRP ₹62.00 and save ₹2.00": how the two prices will look to a customer. */
function MrpHint({ mrp, selling }: { mrp: string; selling: string }) {
  const m = Number(mrp);
  const p = Number(selling);
  if (!mrp || !selling || !(m > 0) || !(p > 0) || p > m) return null;
  const save = m - p;
  return (
    <p className="-mt-2 text-sm text-ink-soft">
      Customers see <span className="num line-through">MRP ₹{m.toFixed(2)}</span> and your price <span className="num font-medium">₹{p.toFixed(2)}</span>
      {save > 0 ? <> — they save <span className="num">₹{save.toFixed(2)}</span> ({((save / m) * 100).toFixed(0)}%).</> : '.'}
    </p>
  );
}


/** A price waiting for the old stock to sell out: say so, and let the owner start it now or keep today's price. */
function WaitingPriceNotice({ product, onChanged }: { product: Product; onChanged: () => void }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const w = product.waitingPrice!;
  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await fn();
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(done);
      onChanged();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const left = w.oldStockLeft.replace(/\.?0+$/, '') || '0';
  return (
    <div className="mb-5 border border-turmeric/50 bg-turmeric-tint/50 p-3 text-sm rounded-panel" role="status">
      <p>
        <span className="font-medium">New price waiting:</span> ₹{w.sellingPrice ?? product.sellingPrice}
        {w.mrp ? ` (MRP ₹${w.mrp})` : ''}. It starts by itself when the {left} old {product.unit} still on the shelf are sold. Until then customers see ₹
        {product.sellingPrice}.
      </p>
      <div className="mt-2 flex flex-wrap gap-3">
        <Button variant="pen" disabled={busy} onClick={() => run(() => productsApi.startWaitingPrice(product.id), 'New price started')}>
          Start it now
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => run(() => productsApi.cancelWaitingPrice(product.id), 'Kept today’s price')}>
          Keep ₹{product.sellingPrice}
        </Button>
      </div>
    </div>
  );
}
