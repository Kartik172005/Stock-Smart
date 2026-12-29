import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import AuthShell from '../components/auth/AuthShell';
import GoogleButton from '../components/auth/GoogleButton';
import Button from '../components/ui/Button';
import Field, { Input } from '../components/ui/Field';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks';

export default function Login() {
  useDocumentTitle('Sign in');
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle, setError, error } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const update = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  function validate() {
    const next = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!form.password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await login(form.email.trim().toLowerCase(), form.password);
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}!`);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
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
      const data = await loginWithGoogle(idToken);
      toast.success(`Welcome back, ${data.user.name.split(' ')[0]}!`);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Sign in to StockSmart"
      subtitle="Continue your virtual trading and learning journey."
      footer={
        <>
          New to StockSmart?{' '}
          <Link to="/register" className="font-semibold text-brand hover:underline">
            Create a free account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-down/30 bg-down-soft px-3.5 py-2.5 text-sm font-medium text-down"
          >
            {error}
          </div>
        )}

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

        <Field label="Password" error={errors.password}>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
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

        <Button type="submit" loading={loading} className="w-full" size="lg">
          {!loading && <LogIn size={17} />}
          Sign in
        </Button>

        <div className="relative py-1 text-center">
          <span className="relative z-10 bg-base px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            or continue with
          </span>
          <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-line" />
        </div>

        <GoogleButton onSuccess={handleGoogle} onError={setError} />
      </form>
    </AuthShell>
  );
}
