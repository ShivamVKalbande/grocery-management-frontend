import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { useAuth } from '../../hooks/useAuth';
import { apiErrorMessage } from '../../services/apiClient';
import { loginSchema, type LoginFormValues } from '../../utils/validation';
import { AuthLayout } from '../../layouts/AuthLayout';
import { homePathForRole } from '../../routes/homePathForRole';
import { decodeAccessToken } from '../../utils/jwt';
import { needsNewPassword, type SetPasswordStep } from '../../features/auth/authApi';
import type { AuthTokens } from '../../types/auth';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState<SetPasswordStep | null>(null);

  const goHome = (tokens: AuthTokens) => {
    const { role } = decodeAccessToken(tokens.accessToken);
    const redirectTo = (location.state as { from?: string } | null)?.from ?? homePathForRole(role);
    navigate(redirectTo, { replace: true });
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const result = await login(values);
      if (needsNewPassword(result)) setStep(result);
      else goHome(result);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  if (step) return <ChooseNewPassword step={step} onDone={goHome} onBack={() => setStep(null)} />;

  return (
    <AuthLayout accent="pen" tagline="Your shop, open to everyone nearby.">
      <h2 className="mb-1 font-display text-3xl font-bold">Sign in</h2>
      <p className="mb-8 text-sm text-ink-soft">For shop owners, managers, staff, and customers.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
        <FormField label="Mobile number" type="tel" autoComplete="tel" placeholder="98765 43210" error={errors.mobile?.message} {...register('mobile')} />
        <FormField label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />

        <Button type="submit" variant="pen" loading={isSubmitting} className="mt-2">
          Sign in
        </Button>
      </form>

      <p className="mt-8 text-sm text-ink-soft">
        New customer?{' '}
        <Link to="/register" className="link">
          Register with your shop's code
        </Link>
      </p>
    </AuthLayout>
  );
}

/** First sign-in with a temporary password from the shop: choose your own. */
function ChooseNewPassword({ step, onDone, onBack }: { step: SetPasswordStep; onDone: (t: AuthTokens) => void; onBack: () => void }) {
  const { setPassword } = useAuth();
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 6) return setError('At least 6 characters');
    if (pw !== again) return setError('The two passwords are not the same');
    setError(null);
    setSaving(true);
    try {
      onDone(await setPassword({ token: step.setPasswordToken, newPassword: pw }));
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthLayout accent="pen" tagline="Your shop, open to everyone nearby.">
      <h2 className="mb-1 font-display text-3xl font-bold">{step.name ? `Welcome, ${step.name}` : 'Welcome'}</h2>
      <p className="mb-8 text-sm text-ink-soft">
        You signed in with a temporary password. Choose your own password now — you’ll use it from next time.
      </p>
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <FormField label="New password" name="new-password" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <FormField
          label="Type it again"
          name="new-password-again"
          type="password"
          autoComplete="new-password"
          value={again}
          onChange={(e) => setAgain(e.target.value)}
          error={error ?? undefined}
        />
        <Button type="submit" variant="pen" loading={saving} className="mt-2">
          Save and continue
        </Button>
      </form>
      <button type="button" onClick={onBack} className="mt-6 text-sm text-ink-soft underline underline-offset-2">
        Back to sign in
      </button>
    </AuthLayout>
  );
}
