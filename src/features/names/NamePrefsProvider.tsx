import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { shopsApi } from '../shops/shopsApi';
import { DEFAULT_NAME_PREFS } from './names';
import { NamePrefsContext } from './namePrefsContext';

/**
 * Gives every product name on the shop and customer screens the signed-in person's languages
 * (their own choice, else the shop's), from GET /shops/me.
 */
export function NamePrefsProvider({ children }: { children: ReactNode }) {
  const { data: shop } = useQuery({ queryKey: ['shops', 'me'], queryFn: shopsApi.getMine, staleTime: 5 * 60_000 });
  const prefs = shop?.names ? { main: shop.names.main, second: shop.names.second } : DEFAULT_NAME_PREFS;
  return <NamePrefsContext.Provider value={prefs}>{children}</NamePrefsContext.Provider>;
}
