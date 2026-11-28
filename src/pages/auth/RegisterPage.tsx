import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { useAuth } from '../../hooks/useAuth';
import { shopsApi } from '../../features/shops/shopsApi';
import { apiErrorMessage } from '../../services/apiClient';
import { customerRegisterSchema, type CustomerRegisterFormValues } from '../../utils/validation';
import { AuthLayout } from '../../layouts/AuthLayout';

/**
 * A customer always registers with exactly one shop, reached through that shop's own link or QR code
 * (/shop/SHIV001/register, or the older /register?shop=SHIV001) or by typing the shop code the shop gave them.
 * There is no list of shops to pick from: customers never choose between shops.
 */
export default function RegisterPage() {
  const { register: doRegister } = useAuth();
  const navigate = useNavigate();
  const params = useParams<{ shopCode?: string }>();
  const [searchParams] = useSearchParams();
  const linkedCode = (params.shopCode ?? searchParams.get('shop') ?? '').trim().toUpperCase();

  // The code being looked up: from the link at first, or whatever the person types.
  const [code, setCode] = useState(linkedCode);
  const [typedCode, setTypedCode] = useState('');

  const shopQuery = useQuery({
    queryKey: ['shops', 'public', code],
    queryFn: () => shopsApi.getPublic(code),
    enabled: code.length >= 3,
    retry: (count, err) => !(axios.isAxiosError(err) && err.response?.status === 404) && count < 1,
  });
  const shop = shopQuery.data;
  const notFound = shopQuery.isError && axios.isAxiosError(shopQuery.error) && shopQuery.error.response?.status === 404;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CustomerRegisterFormValues>({ resolver: zodResolver(customerRegisterSchema), defaultValues: { shopCode: '' } });

  useEffect(() => {
    setValue('shopCode', shop?.shopCode ?? '', { shouldValidate: !!shop });
  }, [shop, setValue]);

  const onSubmit = async (values: CustomerRegisterFormValues) => {
    try {
      await doRegister(values);
      navigate('/app', { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const findShop = (e: React.FormEvent) => {
    e.preventDefault();
    setCode(typedCode.trim().toUpperCase());
  };

  return (
    <AuthLayout accent="turmeric" tagline="Order from your own shop, every time." shopName={shop?.name}>
      <h2 className="mb-1 font-display text-3xl font-bold">Create your account</h2>
      <p className="mb-8 text-sm text-ink-soft">Your account belongs to one shop. You'll only ever see that shop's products and prices.</p>

      {shop ? (
        <div className="mb-6 rounded-panel bg-turmeric-tint px-4 py-3">
          {/* The shop's name is up on the signboard; this only confirms it and offers a way back. */}
          <p className="text-sm text-ink-soft">Registering with</p>
          {shop.address && <p className="font-medium">{shop.address}</p>}
          <button
            type="button"
            onClick={() => {
              setCode('');
              setTypedCode('');
            }}
            className="mt-2 text-sm font-medium text-turmeric-deep underline underline-offset-2"
          >
            Not your shop? Enter a different shop code
          </button>
        </div>
      ) : (
        <form onSubmit={findShop} className="mb-2 flex flex-col gap-3" noValidate>
          {code.length >= 3 && shopQuery.isLoading && <p className="text-sm text-ink-soft">Finding the shop…</p>}
          {notFound && (
            <p className="border border-brick/30 bg-brick-tint px-4 py-3 text-sm text-brick rounded-panel">
              No open shop has the code <span className="num font-medium">{code}</span>. Check it with your shop, or scan the QR code at their counter.
            </p>
          )}
          {shopQuery.isError && !notFound && <p className="text-sm text-brick">{apiErrorMessage(shopQuery.error)}</p>}
          <FormField
            label="Shop code"
            placeholder="e.g. SHIV001"
            autoCapitalize="characters"
            value={typedCode}
            onChange={(e) => setTypedCode(e.target.value.toUpperCase())}
            name="lookupShopCode"
          />
          <p className="-mt-1 text-xs text-ink-soft">Your shop gives you this code, or a QR code / link that fills it in for you.</p>
          <Button type="submit" variant="outline" disabled={typedCode.trim().length < 3}>
            Find my shop
          </Button>
        </form>
      )}

      {shop && (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <input type="hidden" {...register('shopCode')} />
          <FormField label="Your name" autoComplete="name" error={errors.name?.message} {...register('name')} />
          <FormField label="Mobile number" type="tel" autoComplete="tel" placeholder="98765 43210" error={errors.mobile?.message} {...register('mobile')} />
          <FormField label="Email (optional)" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          <FormField label="Password" type="password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />

          <Button type="submit" variant="turmeric" loading={isSubmitting} className="mt-2">
            Create account
          </Button>
        </form>
      )}

      <p className="mt-8 text-sm text-ink-soft">
        Already registered?{' '}
        <Link to="/login" className="font-medium text-turmeric-deep underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
