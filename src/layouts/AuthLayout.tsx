import type { ReactNode } from 'react';

interface AuthLayoutProps {
  accent?: 'pen' | 'turmeric';
  tagline: string;
  /** Once a customer's shop is known, its name goes up on the board instead of the tagline. */
  shopName?: string;
  children: ReactNode;
}

/*
 * The painted shop signboard: a flat board with an inset painted frame and heavy condensed lettering.
 * Two real board schemes — blue board / white letters for signing in (the shop's side),
 * yellow board / dark letters for customer registration — so the screen says which door you came through.
 */
const BOARD: Record<NonNullable<AuthLayoutProps['accent']>, { board: string; frame: string; soft: string }> = {
  pen: { board: 'bg-pen text-paper', frame: 'border-paper/35', soft: 'text-paper/75' },
  turmeric: { board: 'bg-turmeric text-ink', frame: 'border-ink/25', soft: 'text-ink/70' },
};

export function AuthLayout({ accent = 'pen', tagline, shopName, children }: AuthLayoutProps) {
  const b = BOARD[accent];
  return (
    <div className="flex min-h-screen flex-col bg-paper md:flex-row">
      <div className={`p-3 md:sticky md:top-0 md:h-screen md:w-[44%] md:p-5 ${b.board}`}>
        <div className={`flex h-full flex-col justify-between gap-8 rounded-[3px] border-2 px-6 py-6 md:px-10 md:py-10 ${b.frame}`}>
          <div className="font-display text-lg font-bold">Apna Dukaan</div>
          <div>
            <h1 className="font-display text-[2.5rem] leading-[0.95] font-extrabold [font-stretch:75%] sm:text-6xl lg:text-7xl">
              {shopName ?? tagline}
            </h1>
            {shopName && <p className={`mt-3 text-lg ${b.soft}`}>{tagline}</p>}
          </div>
          <p className={`hidden max-w-xs text-sm md:block ${b.soft}`}>
            One shop, one storefront, one till: products, stock and orders for a single neighbourhood store.
          </p>
        </div>
      </div>
      <div className="flex flex-1 justify-center px-6 py-10 sm:px-10 md:items-center md:py-16">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
