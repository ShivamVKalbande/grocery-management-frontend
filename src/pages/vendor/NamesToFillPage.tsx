import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../../components/ui/Button';
import { productsApi, type MissingName } from '../../features/products/productsApi';
import { apiErrorMessage } from '../../services/apiClient';

const LANG = { hi: { label: 'Hindi name', placeholder: 'हिंदी नाम', key: 'nameHi' }, mr: { label: 'Marathi name', placeholder: 'मराठी नाव', key: 'nameMr' } } as const;

/**
 * Names to fill in: the shop's own products without a name in the languages it shows names in. Until then they
 * show in English. Master-list items aren't here: their names come from the master list.
 */
export default function NamesToFillPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ['products', 'missing-names'], queryFn: productsApi.missingNames });

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl font-bold">Names to fill in</h1>
      <p className="mt-2 text-ink-soft">
        Your products without a Hindi or Marathi name show in English until you add one. Products picked from the master list already have theirs.
      </p>
      <p className="mt-1 text-sm text-ink-soft">
        Tip: on a phone, switch the keyboard to Marathi or Hindi (or tap its mic and say the name) to type in Devanagari.
      </p>

      {isLoading && <p className="mt-6 text-ink-soft">Loading…</p>}
      {isError && <p className="mt-6 text-brick">Could not load the list.</p>}
      {data && data.languages.length === 0 && (
        <p className="mt-8 border border-ink/15 p-6 text-ink-soft rounded-panel">
          Your shop shows names in English only, so there’s nothing to fill in. Change it in <Link to="/vendor/shop" className="link">My shop</Link>.
        </p>
      )}
      {data && data.languages.length > 0 && data.total === 0 && (
        <p className="mt-8 border border-ink/15 p-6 text-ink-soft rounded-panel">Nothing to fill in. Every product has its names.</p>
      )}

      {data && data.total > 0 && (
        <>
          <p className="mt-6 text-sm">
            <span className="num font-medium">{data.total}</span> product{data.total === 1 ? '' : 's'} to name
          </p>
          <ul className="mt-2 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
            {data.data.map((p) => (
              <NameRow
                key={p.id}
                product={p}
                languages={data.languages}
                onDone={() => {
                  queryClient.invalidateQueries({ queryKey: ['products'] });
                  queryClient.invalidateQueries({ queryKey: ['catalog'] });
                }}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function NameRow({ product, languages, onDone }: { product: MissingName; languages: ('hi' | 'mr')[]; onDone: () => void }) {
  const [values, setValues] = useState<Record<'hi' | 'mr', string>>({ hi: product.nameHi ?? '', mr: product.nameMr ?? '' });
  const changed = languages.some((l) => values[l].trim() !== ((l === 'hi' ? product.nameHi : product.nameMr) ?? ''));

  const save = useMutation({
    mutationFn: () =>
      productsApi.update(product.id, Object.fromEntries(languages.filter((l) => values[l].trim()).map((l) => [LANG[l].key, values[l].trim()]))),
    onSuccess: () => {
      toast.success(`Saved ${product.name}`);
      onDone();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <li className="p-4">
      <form
        className="flex flex-col gap-3 md:flex-row md:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (changed) save.mutate();
        }}
      >
        <div className="min-w-0 md:w-56">
          <div className="font-medium" lang="en">
            {product.name}
          </div>
          {product.category && <div className="text-sm text-ink-soft">{product.category}</div>}
        </div>
        {languages.map((l) => (
          <div key={l} className="flex flex-col gap-1">
            <label htmlFor={`name-${l}-${product.id}`} className="text-sm font-medium text-ink-soft">
              {LANG[l].label}
            </label>
            <input
              id={`name-${l}-${product.id}`}
              lang={l}
              className="field w-full md:w-52"
              placeholder={LANG[l].placeholder}
              maxLength={150}
              value={values[l]}
              onChange={(e) => setValues((v) => ({ ...v, [l]: e.target.value }))}
            />
          </div>
        ))}
        <Button type="submit" variant="outline" disabled={!changed} loading={save.isPending}>
          Save
        </Button>
      </form>
    </li>
  );
}
