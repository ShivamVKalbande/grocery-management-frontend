import { useQuery } from '@tanstack/react-query';
import { Button } from '../../components/ui/Button';
import { customerApi } from '../../features/customer/customerApi';
import { discountLabel } from '../../features/cart/priceNotes';
import { useAuth } from '../../hooks/useAuth';
import { NameLanguagePicker } from '../../features/names/NameLanguagePicker';

export default function ProfilePage() {
  const { logout } = useAuth();
  const { data: me, isLoading } = useQuery({ queryKey: ['customer', 'me'], queryFn: customerApi.me });
  const { data: discounts } = useQuery({ queryKey: ['customer', 'me', 'discounts'], queryFn: customerApi.myDiscounts });

  if (isLoading || !me) return <p className="text-ink-soft">Loading…</p>;

  const row = (label: string, value: string | null) => (
    <div className="flex justify-between gap-4 px-4 py-3">
      <span className="text-ink-soft">{label}</span>
      <span>{value ?? '—'}</span>
    </div>
  );

  return (
    <div className="max-w-md">
      <h1 className="font-display text-4xl font-bold">Profile</h1>
      <div className="mt-6 divide-y divide-ink/10 border border-ink/15 text-sm rounded-panel overflow-hidden">
        {row('Name', me.name)}
        {row('Mobile', me.mobile)}
        {row('Email', me.email)}
      </div>

      <div className="mt-6 max-w-xs">
        <NameLanguagePicker />
        <p className="mt-1 text-xs text-ink-soft">How product names show for you, on any phone you sign in on.</p>
      </div>

      {discounts && discounts.length > 0 && (
        <>
          <h2 className="mt-8 font-display text-2xl font-bold">Your discounts</h2>
          <ul className="mt-3 divide-y divide-ink/10 border border-leaf/30 bg-leaf-tint text-sm rounded-panel">
            {discounts.map((d) => (
              <li key={d.id} className="flex justify-between gap-4 px-4 py-3">
                <span>{d.product ? d.product.name : 'Everything in the shop'}</span>
                <span className="text-right">
                  <span className="font-medium">{discountLabel({ type: d.discountType, value: d.value }, d.product?.unit ?? undefined)}</span>
                  {d.endsAt && <span className="block text-xs text-ink-soft">until {new Date(d.endsAt).toLocaleDateString()}</span>}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-soft">Already included in the prices you see. If a product also has a shop offer, you get whichever saves you more.</p>
        </>
      )}

      <h2 className="mt-8 font-display text-2xl font-bold">Your shop</h2>
      <div className="mt-3 divide-y divide-ink/10 border border-ink/15 text-sm rounded-panel overflow-hidden">
        {row('Shop', me.shop.name)}
        {row('Address', me.shop.address)}
        {row('Phone', me.shop.phone)}
      </div>
      <p className="mt-2 text-xs text-ink-soft">Your account is tied to this one shop. To move to a different shop, contact the platform administrator.</p>

      <Button variant="outline" className="mt-8" onClick={logout}>
        Sign out
      </Button>
    </div>
  );
}
