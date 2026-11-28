import { TempPasswordCard, type IssuedTempPassword } from '../../components/TempPasswordCard';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { shopsApi } from '../../features/shops/shopsApi';
import { createShopSchema, suggestShopCode, type CreateShopValues } from '../../features/shops/validation';
import { apiErrorMessage } from '../../services/apiClient';
import { Tile } from '../vendor/reports/Tiles';

export default function AdminHomePage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'' | 'ACTIVE' | 'INACTIVE'>('');
  const [creating, setCreating] = useState(false);

  const { data: stats } = useQuery({ queryKey: ['admin', 'stats'], queryFn: shopsApi.platformStats });
  const { data: shops, isLoading } = useQuery({
    queryKey: ['admin', 'shops', q.trim(), status],
    queryFn: () => shopsApi.adminList({ q: q.trim() || undefined, status: status || undefined }),
    placeholderData: (prev) => prev,
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-bold">Shops</h1>
          <p className="mt-2 text-ink-soft">Every shop on the platform. Each one only ever sees its own data.</p>
        </div>
        <Button variant="ink" onClick={() => setCreating(true)}>
          Create shop
        </Button>
      </div>

      {stats && (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label="Shops" value={stats.totalShops} hint={`${stats.activeShops} active`} />
          <Tile label="Registered customers" value={stats.registeredCustomers} />
          <Tile label="Today's orders" value={stats.todaysOrders} hint={`₹${stats.todaysSales}`} />
          <Tile label="All orders" value={stats.totalOrders} hint={`₹${stats.totalSales}, cancelled excluded`} />
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-end gap-4">
        <div className="w-full max-w-xs">
          <FormField label="Search" placeholder="Shop, code, owner or mobile" value={q} onChange={(e) => setQ(e.target.value)} name="q" />
        </div>
        <div className="flex gap-1 text-sm">
          {(
            [
              ['', 'All'],
              ['ACTIVE', 'Active'],
              ['INACTIVE', 'Switched off'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setStatus(value)}
              className={`px-3 py-2 font-medium ${status === value ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/10'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Shop</th>
              <th className="px-4 py-2 font-medium">Owner</th>
              <th className="px-4 py-2 text-right font-medium">Customers</th>
              <th className="px-4 py-2 text-right font-medium">Orders</th>
              <th className="px-4 py-2 text-right font-medium">Sales</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-ink-soft">
                  Loading…
                </td>
              </tr>
            )}
            {shops?.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-ink-soft">
                  {q || status ? 'No shops match.' : 'No shops yet. Create the first one.'}
                </td>
              </tr>
            )}
            {shops?.map((s) => (
              <tr key={s.id} className={s.status === 'INACTIVE' ? 'text-ink-soft' : ''}>
                <td className="px-4 py-3">
                  <div className="font-medium">{s.name}</div>
                  <div className="num text-ink-soft">{s.shopCode}</div>
                </td>
                <td className="px-4 py-3">
                  <div>{s.owner?.name ?? '—'}</div>
                  <div className="num text-ink-soft">{s.owner?.mobile}</div>
                </td>
                <td className="num px-4 py-3 text-right">{s.customerCount}</td>
                <td className="num px-4 py-3 text-right">{s.orderCount}</td>
                <td className="num px-4 py-3 text-right">₹{s.salesTotal}</td>
                <td className="px-4 py-3">{s.status === 'ACTIVE' ? <Badge tone="leaf">Active</Badge> : <Badge tone="brick">Switched off</Badge>}</td>
                <td className="px-4 py-3 text-right">
                  <Link to={`/admin/shops/${s.id}`} className="font-medium underline underline-offset-2">
                    Manage
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {creating && <CreateShopModal onClose={() => setCreating(false)} />}
    </div>
  );
}

function CreateShopModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setValue,
    getFieldState,
    formState: { errors, isSubmitting },
  } = useForm<CreateShopValues>({
    resolver: zodResolver(createShopSchema),
    defaultValues: { shopName: '', shopCode: '', address: '', phone: '', ownerName: '', ownerMobile: '' },
  });
  const [created, setCreated] = useState<{ shopId: number; values: CreateShopValues; issued: IssuedTempPassword } | null>(null);

  const onSubmit = async (values: CreateShopValues) => {
    try {
      const res = await shopsApi.adminCreate({ ...values, address: values.address || undefined, phone: values.phone || undefined });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      setCreated({ shopId: res.shopId, values, issued: res }); // show the owner's temporary password before leaving
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const nameField = register('shopName');
  const codeField = register('shopCode');

  if (created) {
    return (
      <Modal title={`${created.values.shopName} created`} onClose={onClose}>
        <TempPasswordCard name={created.values.ownerName} mobile={created.values.ownerMobile} issued={created.issued} appName={created.values.shopName} />
        <Button
          variant="ink"
          className="mt-5 w-full"
          onClick={() => {
            onClose();
            navigate(`/admin/shops/${created.shopId}`);
          }}
        >
          Go to the shop
        </Button>
      </Modal>
    );
  }

  return (
    <Modal title="Create shop" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <FormField
          label="Shop name"
          placeholder="Shiv Grocery Store"
          error={errors.shopName?.message}
          {...nameField}
          onChange={(e) => {
            nameField.onChange(e);
            // Suggest a code until the admin types one themselves.
            if (!getFieldState('shopCode').isDirty) setValue('shopCode', suggestShopCode(e.target.value));
          }}
        />
        <FormField
          label="Shop code"
          placeholder="SHIV001"
          autoCapitalize="characters"
          error={errors.shopCode?.message}
          {...codeField}
          onChange={(e) => {
            e.target.value = e.target.value.toUpperCase();
            codeField.onChange(e);
          }}
        />
        <p className="-mt-2 text-xs text-ink-soft">Customers type this to register, and it starts every order number. It can’t be changed later.</p>
        <FormField label="Address (optional)" error={errors.address?.message} {...register('address')} />
        <FormField label="Shop phone (optional)" type="tel" error={errors.phone?.message} {...register('phone')} />

        <div className="mt-2 border-t border-ink/10 pt-4 text-sm font-medium text-ink-soft">Owner’s sign-in</div>
        <FormField label="Owner’s name" error={errors.ownerName?.message} {...register('ownerName')} />
        <FormField label="Owner’s mobile number" type="tel" placeholder="98765 43210" error={errors.ownerMobile?.message} {...register('ownerMobile')} />
        <p className="-mt-2 text-xs text-ink-soft">You’ll get a temporary password to give the owner. They choose their own when they first sign in.</p>

        <Button type="submit" variant="ink" loading={isSubmitting} className="mt-2">
          Create shop
        </Button>
      </form>
    </Modal>
  );
}
