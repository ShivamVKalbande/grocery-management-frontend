import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../../../components/ui/Button';
import { choiceKey, choiceLabel, NAME_CHOICES, parseChoice, pickNames } from '../../../features/names/names';
import { shopsApi, type MyShop } from '../../../features/shops/shopsApi';
import { apiErrorMessage } from '../../../services/apiClient';

const SAMPLE = { name: 'Sugar', nameMr: 'साखर', nameHi: 'चीनी' };

/** Owner: the languages product names show in for everyone in the shop, unless someone picks their own. */
export function NameLanguageSettings({ shop, canEdit }: { shop: MyShop; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const current = choiceKey({ main: shop.nameLanguage ?? 'en', second: shop.secondNameLanguage ?? 'mr' });
  const [value, setValue] = useState(current);
  const [saving, setSaving] = useState(false);
  const preview = pickNames(SAMPLE, parseChoice(value));

  const save = async () => {
    const c = parseChoice(value);
    setSaving(true);
    try {
      const updated = await shopsApi.updateOrderHandling({ nameLanguage: c.main, secondNameLanguage: c.second });
      queryClient.setQueryData(['shops', 'me'], (old: MyShop | undefined) => ({ ...old, ...updated }));
      toast.success(`Product names now show in ${choiceLabel(c)}`);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-6 border border-ink/15 p-6 rounded-panel">
      <h2 className="font-display text-2xl font-bold">Product names</h2>
      <p className="mt-2 text-sm text-ink-soft">
        The language names show in for your customers and team, with a smaller second name underneath. Anyone can change it for themselves (customers in
        Profile, your team at the bottom of the menu). A product without a name in that language shows its English name.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-6">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="shop-name-languages" className="text-sm font-medium text-ink">
            Show names in
          </label>
          <select id="shop-name-languages" className="field" value={value} disabled={!canEdit} onChange={(e) => setValue(e.target.value)}>
            {NAME_CHOICES.map((c) => (
              <option key={choiceKey(c)} value={choiceKey(c)}>
                {choiceLabel(c)}
              </option>
            ))}
          </select>
        </div>
        <div aria-label="Example" className="min-w-40 border border-dashed border-ink/25 px-4 py-2 rounded-panel">
          <div className="text-xs text-ink-soft">Looks like</div>
          <div className="font-medium" lang={preview.mainLang}>
            {preview.main}
          </div>
          {preview.second && (
            <div className="text-sm text-ink-soft" lang={preview.secondLang!}>
              {preview.second}
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        {canEdit && (
          <Button loading={saving} disabled={value === current} onClick={save}>
            Save
          </Button>
        )}
        <Link to="/vendor/names" className="link text-sm">
          Products without Hindi or Marathi names
        </Link>
      </div>
      {!canEdit && <p className="mt-2 text-xs text-ink-soft">Only the owner changes the shop’s default.</p>}
    </section>
  );
}
