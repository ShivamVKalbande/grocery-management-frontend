import { CostAccessSettings } from './components/CostAccessSettings';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { ShopRegistrationCard } from '../../components/ShopRegistrationCard';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { shopsApi } from '../../features/shops/shopsApi';
import { shopDetailsSchema, type ShopDetailsValues } from '../../features/shops/validation';
import { useAuth } from '../../hooks/useAuth';
import { apiErrorMessage } from '../../services/apiClient';
import { OrderHandlingSettings } from './components/OrderHandlingSettings';
import { UpiSettings } from './components/UpiSettings';
import { NameLanguageSettings } from './components/NameLanguageSettings';

/** Owner: the shop's name, address and phone (printed on every bill), and the link / QR code customers register with. */
export default function ShopSettingsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'SHOP_OWNER';
  const queryClient = useQueryClient();
  const { data: shop, isLoading } = useQuery({ queryKey: ['shops', 'me'], queryFn: shopsApi.getMine });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ShopDetailsValues>({ resolver: zodResolver(shopDetailsSchema), defaultValues: { name: '', address: '', phone: '' } });

  useEffect(() => {
    if (shop) reset({ name: shop.name, address: shop.address ?? '', phone: shop.phone ?? '' });
  }, [shop, reset]);

  const save = async (values: ShopDetailsValues) => {
    try {
      const updated = await shopsApi.updateMine({ name: values.name, address: values.address || null, phone: values.phone || null });
      queryClient.setQueryData(['shops', 'me'], updated);
      queryClient.invalidateQueries({ queryKey: ['customer', 'me'] });
      toast.success('Saved. New bills will show these details.');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  if (isLoading || !shop) return <p className="text-ink-soft">Loading…</p>;

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl font-bold">My shop</h1>
      <p className="mt-2 text-ink-soft">How your shop appears to customers and on the bills you print.</p>

      <section className="mt-8 border border-ink/15 p-6 rounded-panel">
        <h2 className="font-display text-2xl font-bold">Shop details</h2>
        {isOwner ? (
          <form onSubmit={handleSubmit(save)} className="mt-4 flex flex-col gap-4" noValidate>
            <FormField label="Shop name" error={errors.name?.message} {...register('name')} />
            <FormField label="Address" placeholder="Shop no., street, area, city" error={errors.address?.message} {...register('address')} />
            <FormField label="Phone" type="tel" placeholder="98220 12345" error={errors.phone?.message} {...register('phone')} />
            <p className="-mt-1 text-xs text-ink-soft">The shop code ({shop.shopCode}) can’t be changed: it is in your QR code and every order number.</p>
            <div>
              <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                Save details
              </Button>
            </div>
          </form>
        ) : (
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-ink-soft">Name</dt>
            <dd>{shop.name}</dd>
            <dt className="text-ink-soft">Address</dt>
            <dd>{shop.address ?? '—'}</dd>
            <dt className="text-ink-soft">Phone</dt>
            <dd className="num">{shop.phone ?? '—'}</dd>
            <dd className="text-xs text-ink-soft sm:col-span-2">Only the owner can change these.</dd>
          </dl>
        )}
      </section>

      <NameLanguageSettings key={`names-${shop.nameLanguage}-${shop.secondNameLanguage}`} shop={shop} canEdit={isOwner} />
      {(isOwner || user?.role === 'SHOP_MANAGER') && <UpiSettings key={`upi-${shop.upiId ?? ''}-${shop.upiPayeeName ?? ''}`} shop={shop} canEdit={isOwner} />}
      <OrderHandlingSettings key={String(shop.autoAssignOrders)} shop={shop} canEdit={isOwner} />
      <CostAccessSettings key={`costs-${String(shop.staffCanSeeCosts)}`} shop={shop} canEdit={isOwner} />

      <section className="mt-6 border border-ink/15 p-6 rounded-panel">
        <h2 className="font-display text-2xl font-bold">Let customers register</h2>
        <p className="mb-5 mt-1 text-sm text-ink-soft">Put the QR code on your counter, or send the link on WhatsApp. Customers can also type the shop code.</p>
        <ShopRegistrationCard shopName={shop.name} shopCode={shop.shopCode} />
      </section>
    </div>
  );
}
