import { useCanSeeCosts } from '../../../hooks/useCanSeeCosts';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { Modal, ModalFooter } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { productsApi } from '../../../features/products/productsApi';
import type { Product, ProductUnit } from '../../../features/products/types';
import { apiErrorMessage } from '../../../services/apiClient';

const MONEY = /^\d{1,8}(\.\d{1,2})?$/;
const QTY = /^\d{1,9}(\.\d{1,3})?$/;
/** "Pack of 4" → "PACK-OF-4", for a suggested product code. */
const slug = (s: string) => s.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Another size or pack of a product (Lux Soap 200 g, Pack of 4). It gets its own code, prices and stock; the name,
 * other names, search words and category come from the main product. Customers see one card with a button per size.
 */
export function AddSizeModal({ main, onClose }: { main: Product; onClose: () => void }) {
  const queryClient = useQueryClient();
  const costs = useCanSeeCosts();
  const [v, setV] = useState({
    mainSizeLabel: '',
    sizeLabel: '',
    productCode: '',
    unit: main.unit as ProductUnit,
    mrp: '',
    purchasePrice: '',
    sellingPrice: '',
    minStockThreshold: '0',
    openingStock: '0',
  });
  const [codeTouched, setCodeTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));

  const code = codeTouched ? v.productCode : v.sizeLabel ? `${main.productCode}-${slug(v.sizeLabel)}` : '';
  const errors: Partial<Record<keyof typeof v, string>> = {};
  if (!main.sizeLabel && !v.mainSizeLabel.trim()) errors.mainSizeLabel = `Enter the size of the ${main.name} you already have, e.g. 100 g`;
  if (!v.sizeLabel.trim()) errors.sizeLabel = 'Enter the new size, e.g. 200 g or Pack of 4';
  if (!code.trim()) errors.productCode = 'Enter a code';
  if (v.mrp && !MONEY.test(v.mrp)) errors.mrp = 'An amount like 65 or 64.50';
  if (costs && (!MONEY.test(v.purchasePrice) || Number(v.purchasePrice) <= 0)) errors.purchasePrice = 'What you pay for one';
  if (!MONEY.test(v.sellingPrice) || Number(v.sellingPrice) <= 0) errors.sellingPrice = 'Your price for one';
  else if (v.mrp && MONEY.test(v.mrp) && Number(v.sellingPrice) > Number(v.mrp)) errors.sellingPrice = `More than the MRP ₹${v.mrp}`;
  if (!QTY.test(v.minStockThreshold)) errors.minStockThreshold = 'A number like 5';
  if (!QTY.test(v.openingStock)) errors.openingStock = 'A number like 12';
  const show = (k: keyof typeof v) => (tried ? errors[k] : undefined);

  const save = async () => {
    setTried(true);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      await productsApi.create({
        sizeOf: main.id,
        ...(main.sizeLabel ? {} : { mainSizeLabel: v.mainSizeLabel.trim() }),
        sizeLabel: v.sizeLabel.trim(),
        productCode: code.trim(),
        name: main.name,
        unit: v.unit,
        mrp: v.mrp || null,
        ...(costs ? { purchasePrice: v.purchasePrice } : {}),
        sellingPrice: v.sellingPrice,
        minStockThreshold: v.minStockThreshold,
        openingStock: v.openingStock,
      });
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(`${main.name} ${v.sizeLabel.trim()} added`);
      onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Add a size — ${main.name}`} onClose={onClose} accent="pen" size="lg">
      <p className="mb-5 text-sm text-ink-soft">
        A different size or pack of {main.name}, with its own price and stock. Customers see one {main.name} with a button for each size.
      </p>
      <div className="flex flex-col gap-4">
        {!main.sizeLabel && (
          <FormField
            label={`Size of the ${main.name} you already have`}
            placeholder="e.g. 100 g"
            value={v.mainSizeLabel}
            name="size-mainSizeLabel" onChange={set('mainSizeLabel')}
            error={show('mainSizeLabel')}
          />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="New size" placeholder="e.g. 200 g or Pack of 4" value={v.sizeLabel} name="size-sizeLabel" onChange={set('sizeLabel')} error={show('sizeLabel')} />
          <FormField
            label="Product code"
            name="size-productCode"
            value={code}
            onChange={(e) => {
              setCodeTouched(true);
              setV((s) => ({ ...s, productCode: e.target.value }));
            }}
            error={show('productCode')}
          />
        </div>
        <div className={`grid gap-4 ${costs ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
          <Select label="Unit" value={v.unit} name="size-unit" onChange={set('unit')}>
            <option value="PIECE">PIECE</option>
            <option value="KG">KG</option>
            <option value="GRAM">GRAM</option>
            <option value="LITER">LITER</option>
            <option value="ML">ML</option>
          </Select>
          <FormField label="MRP (₹)" placeholder="Empty if none" inputMode="decimal" value={v.mrp} name="size-mrp" onChange={set('mrp')} error={show('mrp')} />
          {costs && <FormField label="Purchase price (₹)" inputMode="decimal" value={v.purchasePrice} name="size-purchasePrice" onChange={set('purchasePrice')} error={show('purchasePrice')} />}
          <FormField label="Selling price (₹)" inputMode="decimal" value={v.sellingPrice} name="size-sellingPrice" onChange={set('sellingPrice')} error={show('sellingPrice')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Stock you have now" inputMode="decimal" value={v.openingStock} name="size-openingStock" onChange={set('openingStock')} error={show('openingStock')} />
          <FormField label="Minimum stock threshold" inputMode="decimal" value={v.minStockThreshold} name="size-minStockThreshold" onChange={set('minStockThreshold')} error={show('minStockThreshold')} />
        </div>
      </div>
      <ModalFooter>
        <Button variant="pen" loading={saving} onClick={save} className="w-full sm:w-auto">
          Add size
        </Button>
      </ModalFooter>
    </Modal>
  );
}
