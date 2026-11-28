import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { Modal, ModalFooter } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { apiErrorMessage } from '../../services/apiClient';
import type { MasterItem, MasterItemInput, MasterUnit } from './masterApi';

/**
 * Add or change a master list item: details only, no prices. Used by a shop (suggest an item / fix its own
 * suggestion) and by the admin. For another size of an item, pass `sizeOf`: the name and other details come from it.
 */
export function MasterItemModal({
  title,
  item,
  sizeOf,
  intro,
  submitLabel,
  onSubmit,
  onClose,
}: {
  title: string;
  item?: MasterItem;
  sizeOf?: MasterItem;
  intro?: string;
  submitLabel: string;
  onSubmit: (input: MasterItemInput) => Promise<void>;
  onClose: () => void;
}) {
  const isSize = !!sizeOf || item?.sizeOf != null;
  const [v, setV] = useState({
    name: item?.name ?? sizeOf?.name ?? '',
    nameMr: item?.nameMr ?? '',
    nameHi: item?.nameHi ?? '',
    brand: item?.brand ?? '',
    categoryName: item?.categoryName ?? '',
    unit: (item?.unit ?? sizeOf?.unit ?? 'PIECE') as MasterUnit,
    sizeLabel: item?.sizeLabel ?? '',
    keywords: item?.keywords ?? '',
    description: item?.description ?? '',
  });
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));

  const errors: Partial<Record<keyof typeof v, string>> = {};
  if (!isSize && !v.name.trim()) errors.name = 'Enter the name';
  if (isSize && !v.sizeLabel.trim()) errors.sizeLabel = 'Enter the size, e.g. 200 g or Pack of 4';
  const show = (k: keyof typeof v) => (tried ? errors[k] : undefined);

  const save = async () => {
    setTried(true);
    setError(null);
    if (Object.keys(errors).length) return;
    setSaving(true);
    const blank = (s: string) => (s.trim() ? s.trim() : null);
    try {
      await onSubmit(
        isSize
          ? { name: v.name, unit: v.unit, sizeLabel: v.sizeLabel.trim(), ...(sizeOf ? { sizeOf: sizeOf.id } : {}) }
          : {
              name: v.name.trim(),
              nameMr: blank(v.nameMr),
              nameHi: blank(v.nameHi),
              brand: blank(v.brand),
              categoryName: blank(v.categoryName),
              unit: v.unit,
              sizeLabel: blank(v.sizeLabel),
              keywords: blank(v.keywords),
              description: blank(v.description),
            }
      );
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose} accent="pen" size="lg">
      {intro && <p className="mb-4 text-sm text-ink-soft">{intro}</p>}
      <div className="flex flex-col gap-4">
        {isSize ? (
          <p className="text-sm">
            Another size of <span className="font-medium">{sizeOf?.name ?? item?.name}</span>. Its names, brand, category and search words are the same.
          </p>
        ) : (
          <>
            <FormField label="Name (English)" name="m-name" value={v.name} onChange={set('name')} error={show('name')} placeholder="e.g. Tata Salt" />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Name in Marathi" name="m-nameMr" value={v.nameMr} onChange={set('nameMr')} placeholder="e.g. टाटा मीठ" />
              <FormField label="Name in Hindi" name="m-nameHi" value={v.nameHi} onChange={set('nameHi')} placeholder="e.g. टाटा नमक" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Brand" name="m-brand" value={v.brand} onChange={set('brand')} placeholder="e.g. Tata" />
              <FormField label="Category" name="m-categoryName" value={v.categoryName} onChange={set('categoryName')} placeholder="e.g. Grocery" />
            </div>
          </>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={isSize ? 'Size' : 'Size or pack (optional)'}
            name="m-sizeLabel"
            value={v.sizeLabel}
            onChange={set('sizeLabel')}
            error={show('sizeLabel')}
            placeholder="e.g. 1 kg, 200 g, Pack of 4"
          />
          <Select label="Sold by" name="m-unit" value={v.unit} onChange={set('unit')}>
            <option value="PIECE">Piece / packet (PIECE)</option>
            <option value="KG">Weight (KG)</option>
            <option value="GRAM">Weight (GRAM)</option>
            <option value="LITER">Volume (LITER)</option>
            <option value="ML">Volume (ML)</option>
          </Select>
        </div>
        {!isSize && (
          <>
            <FormField label="Other words people search with (optional)" name="m-keywords" value={v.keywords} onChange={set('keywords')} placeholder="e.g. namak, salt, मीठ" />
            <FormField label="Description (optional)" name="m-description" value={v.description} onChange={set('description')} />
          </>
        )}
        <p className="text-xs text-ink-soft">No prices here: each shop adds its own MRP, prices and stock.</p>
        {error && (
          <p role="alert" className="border border-brick/30 bg-brick-tint px-3 py-2 text-sm rounded-panel">
            {error}
          </p>
        )}
      </div>
      <ModalFooter>
        <Button variant="pen" loading={saving} onClick={save} className="w-full sm:w-auto">
          {submitLabel}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
