import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, UserPlus, Wallet } from 'lucide-react';
import AuthShell from '../components/auth/AuthShell';
import GoogleButton from '../components/auth/GoogleButton';
import Button from '../components/ui/Button';
import Field, { Input } from '../components/ui/Field';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks';
import { formatINR } from '../utils/format';
import { INITIAL_BALANCE } from '../utils/constants';

export default function Register() {
  useDocumentTitle('Create account');
  const navigate = useNavigate();
  const { register, loginWithGoogle, setError, error } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const update = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (form.name.trim().length > 60) next.name = 'Name must be 60 characters or fewer.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      toast.success(
        `Account created — ${formatINR(data.wallet.startingBalance, { decimals: 0 })} virtual cash credited!`,
        { icon: '🎉' }
      );
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(err.details || {});
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle(idToken) {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle(idToken);
      toast.success('Signed in with Google — your virtual portfolio is ready.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your free account"
      subtitle="Get an independent virtual portfolio and start learning today."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-brand/25 bg-brand/8 p-3.5">
          <span className="rounded-lg bg-brand/15 p-2 text-brand">
            <Wallet size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">
              {formatINR(INITIAL_BALANCE, { decimals: 0 })} virtual balance
            </p>
            <p className="text-[11px] text-muted">
              Credited automatically · paper money only, never real funds
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-down/30 bg-down-soft px-3.5 py-2.5 text-sm font-medium text-down"
          >
            {error}
          </div>
        )}

        <Field label="Full name" error={errors.name}>
          <Input
            type="text"
            autoComplete="name"
            placeholder="e.g. Aditi Rao"
            value={form.name}
            onChange={update('name')}
            invalid={Boolean(errors.name)}
          />
        </Field>

        <Field label="Email address" error={errors.email}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={update('email')}
            invalid={Boolean(errors.email)}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" error={errors.password}>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Min. 6 characters"
                value={form.password}
                onChange={update('password')}
                invalid={Boolean(errors.password)}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>

          <Field label="Confirm password" error={errors.confirm}>
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repeat password"
              value={form.confirm}
              onChange={update('confirm')}
              invalid={Boolean(errors.confirm)}
            />
          </Field>
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          {!loading && <UserPlus size={17} />}
          Create account
        </Button>

        <div className="relative py-1 text-center">
          <span className="relative z-10 bg-base px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            or sign up with
          </span>
          <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-line" />
        </div>

        <GoogleButton onSuccess={handleGoogle} onError={setError} label="signup_with" />
      </form>
    </AuthShell>
  );
}
