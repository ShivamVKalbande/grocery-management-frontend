import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { ShopRegistrationCard } from '../../components/ShopRegistrationCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { shopsApi, type AdminShop } from '../../features/shops/shopsApi';
import { shopDetailsSchema, type ShopDetailsValues } from '../../features/shops/validation';
import { TempPasswordCard, type IssuedTempPassword } from '../../components/TempPasswordCard';
import { apiErrorMessage } from '../../services/apiClient';
import { Tile } from '../vendor/reports/Tiles';

export default function AdminShopPage() {
  const id = Number(useParams().id);
  const { data: shop, isLoading, isError, error } = useQuery({ queryKey: ['admin', 'shop', id], queryFn: () => shopsApi.adminGet(id), enabled: Number.isInteger(id) && id > 0 });

  if (isLoading) return <p className="text-ink-soft">Loading…</p>;
  if (isError || !shop)
    return (
      <div>
        <BackLink />
        <p className="mt-4 text-ink-soft">{isError ? apiErrorMessage(error) : 'Shop not found.'}</p>
      </div>
    );

  return (
    <div className="max-w-4xl">
      <BackLink />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-4xl font-bold">{shop.name}</h1>
        {shop.status === 'ACTIVE' ? <Badge tone="leaf">Active</Badge> : <Badge tone="brick">Switched off</Badge>}
      </div>
      <p className="num mt-1 text-ink-soft">
        {shop.shopCode} · on the platform since {new Date(shop.createdAt).toLocaleDateString()}
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Customers" value={shop.customerCount} hint="with an app account" />
        <Tile label="Team" value={shop.teamCount} hint="owner included" />
        <Tile label="Products" value={shop.productCount} />
        <Tile label="Orders" value={shop.orderCount} hint={`₹${shop.salesTotal}${shop.lastOrderAt ? ` · last ${new Date(shop.lastOrderAt).toLocaleDateString()}` : ''}`} />
      </div>

      <DetailsSection shop={shop} />
      <OwnerSection shop={shop} />

      <section className="mt-6 border border-ink/15 p-6 rounded-panel">
        <h2 className="font-display text-2xl font-bold">Customer registration</h2>
        <p className="mb-5 mt-1 text-sm text-ink-soft">Hand this to the owner when you set the shop up. They can also find it under “My shop”.</p>
        <ShopRegistrationCard shopName={shop.name} shopCode={shop.shopCode} />
      </section>

      <StatusSection shop={shop} />
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/admin" className="text-sm font-medium underline underline-offset-2">
      ← All shops
    </Link>
  );
}

function useRefreshShop(id: number) {
  const queryClient = useQueryClient();
  return (updated?: AdminShop) => {
    if (updated) queryClient.setQueryData(['admin', 'shop', id], updated);
    queryClient.invalidateQueries({ queryKey: ['admin'] });
  };
}

function DetailsSection({ shop }: { shop: AdminShop }) {
  const refresh = useRefreshShop(shop.id);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ShopDetailsValues>({ resolver: zodResolver(shopDetailsSchema) });

  useEffect(() => reset({ name: shop.name, address: shop.address ?? '', phone: shop.phone ?? '' }), [shop, reset]);

  const save = async (v: ShopDetailsValues) => {
    try {
      refresh(await shopsApi.adminUpdate(shop.id, { name: v.name, address: v.address || null, phone: v.phone || null }));
      toast.success('Saved');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <section className="mt-8 border border-ink/15 p-6 rounded-panel">
      <h2 className="font-display text-2xl font-bold">Shop details</h2>
      <form onSubmit={handleSubmit(save)} className="mt-4 flex flex-col gap-4" noValidate>
        <FormField label="Shop name" error={errors.name?.message} {...register('name')} />
        <FormField label="Address" error={errors.address?.message} {...register('address')} />
        <FormField label="Phone" type="tel" error={errors.phone?.message} {...register('phone')} />
        <div>
          <Button type="submit" variant="ink" loading={isSubmitting} disabled={!isDirty}>
            Save details
          </Button>
        </div>
      </form>
    </section>
  );
}

function OwnerSection({ shop }: { shop: AdminShop }) {
  const [issued, setIssued] = useState<IssuedTempPassword | null>(null);
  const [making, setMaking] = useState(false);

  const make = async () => {
    setMaking(true);
    try {
      setIssued(await shopsApi.adminResetOwnerPassword(shop.id));
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setMaking(false);
    }
  };

  return (
    <section className="mt-6 border border-ink/15 p-6 rounded-panel">
      <h2 className="font-display text-2xl font-bold">Owner</h2>
      {shop.owner ? (
        <>
          <p className="mt-2">
            {shop.owner.name ?? '—'} <span className="num text-ink-soft">· {shop.owner.mobile}</span>
          </p>
          {issued ? (
            <div className="mt-4">
              <TempPasswordCard name={shop.owner.name} mobile={shop.owner.mobile} issued={issued} appName={shop.name} />
            </div>
          ) : (
            <>
              <Button variant="outline" className="mt-4" loading={making} onClick={make}>
                Make new temporary password
              </Button>
              <p className="mt-2 text-xs text-ink-soft">
                For an owner who has forgotten theirs: their old password stops working and they’re signed out everywhere. Their team members’ passwords
                are reset by the owner, on the Team page.
              </p>
            </>
          )}
        </>
      ) : (
        <p className="mt-2 text-ink-soft">This shop has no owner account.</p>
      )}
    </section>
  );
}

function StatusSection({ shop }: { shop: AdminShop }) {
  const refresh = useRefreshShop(shop.id);
  const active = shop.status === 'ACTIVE';
  const toggle = useMutation({
    mutationFn: () => shopsApi.adminUpdate(shop.id, { status: active ? 'INACTIVE' : 'ACTIVE' }),
    onSuccess: (updated) => {
      refresh(updated);
      toast.success(active ? `${shop.name} is switched off` : `${shop.name} is active again`);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <section className={`mt-6 rounded-panel border p-6 ${active ? 'border-brick/40' : 'border-leaf/40'}`}>
      <h2 className="font-display text-2xl font-bold">{active ? 'Switch off this shop' : 'Switch this shop back on'}</h2>
      <p className="mt-2 text-sm text-ink-soft">
        {active
          ? 'Everyone in the shop (owner, team and customers) is signed out on their next click and can’t sign in. New customers can’t register. Nothing is deleted.'
          : 'The owner, team and customers can sign in again with their existing passwords, and everything is as they left it.'}
      </p>
      <Button
        variant="outline"
        className={`mt-4 ${active ? 'border-brick text-brick hover:border-brick' : ''}`}
        loading={toggle.isPending}
        onClick={() => (!active || confirm(`Switch off ${shop.name}? Everyone in it is locked out straight away.`)) && toggle.mutate()}
      >
        {active ? 'Switch off shop' : 'Switch shop back on'}
      </Button>
    </section>
  );
}
