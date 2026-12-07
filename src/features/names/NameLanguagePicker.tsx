import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { apiErrorMessage } from '../../services/apiClient';
import { shopsApi, type MyShop } from '../shops/shopsApi';
import { choiceKey, choiceLabel, NAME_CHOICES, parseChoice } from './names';

const SHOP = 'shop';

/**
 * "Product names in": the signed-in person's own choice, kept on their account (so it follows them to any
 * phone), or the shop's default. For customers, staff, managers and the owner alike.
 */
export function NameLanguagePicker({ className = '', id = 'my-name-languages' }: { className?: string; id?: string }) {
  const queryClient = useQueryClient();
  const { data: shop } = useQuery({ queryKey: ['shops', 'me'], queryFn: shopsApi.getMine, staleTime: 5 * 60_000 });
  const [saving, setSaving] = useState(false);
  if (!shop?.names) return null;

  const shopDefault = { main: shop.nameLanguage ?? 'en', second: shop.secondNameLanguage ?? 'mr' } as const;
  const value = shop.names.ownChoice ? choiceKey(shop.names) : SHOP;

  const change = async (key: string) => {
    setSaving(true);
    try {
      const names = await shopsApi.setMyNames(key === SHOP ? { followShop: true } : parseChoice(key));
      queryClient.setQueryData(['shops', 'me'], (old: MyShop | undefined) => (old ? { ...old, names } : old));
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        Product names in
      </label>
      <select id={id} className="field" value={value} disabled={saving} onChange={(e) => change(e.target.value)}>
        <option value={SHOP}>Shop’s choice ({choiceLabel(shopDefault)})</option>
        {NAME_CHOICES.map((c) => (
          <option key={choiceKey(c)} value={choiceKey(c)}>
            {choiceLabel(c)}
          </option>
        ))}
      </select>
    </div>
  );
}
