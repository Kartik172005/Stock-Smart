import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BadgeCheck,
  Database,
  LogOut,
  Mail,
  Moon,
  RefreshCw,
  Save,
  ShieldCheck,
  Sun,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useAsync, useDocumentTitle } from '../hooks';
import { Panel, SectionHeader } from '../components/ui/Panel';
import Button from '../components/ui/Button';
import Field, { Input } from '../components/ui/Field';
import { Badge } from '../components/ui/Badge';
import { DataSourceNote } from '../layout/Topbar';
import { cn, formatDate, formatINR, formatPercent } from '../utils/format';
import { APP_NAME, INITIAL_BALANCE } from '../utils/constants';
import { portfolioApi } from '../services/endpoints';

export default function Profile() {
  useDocumentTitle('Profile');
  const navigate = useNavigate();
  const { user, wallet, updateProfile, logout, refreshProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
  }, [user?.name]);

  const { data: summary, loading, reload } = useAsync(() => portfolioApi.summary(), []);

  async function save(event) {
    event.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name: name.trim() });
      toast.success('Profile updated.');
      refreshProfile();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Identity */}
        <Panel className="lg:col-span-1">
          <div className="text-center">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand/15 text-2xl font-extrabold text-brand">
              {(user?.name || '?').slice(0, 1).toUpperCase()}
            </span>
            <h2 className="mt-3 text-lg font-bold text-ink">{user?.name}</h2>
            <p className="text-sm text-muted">{user?.email}</p>

            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Badge tone="brand">{user?.provider === 'google' ? 'Google account' : 'Email account'}</Badge>
              <Badge tone="up" icon={BadgeCheck}>
                Verified learner
              </Badge>
            </div>
          </div>

          <div className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
            <InfoRow
              icon={UserIcon}
              label="Display name"
              value={user?.name || '—'}
            />
            <InfoRow icon={Mail} label="Email" value={user?.email || '—'} />
            <InfoRow
              icon={ShieldCheck}
              label="Member since"
              value={user?.createdAt ? formatDate(user.createdAt) : '—'}
            />
            <InfoRow
              icon={Database}
              label="Data source"
              value="Simulated market feed"
              mono={false}
            />
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <Button variant="secondary" onClick={() => navigate('/dashboard')}>
              <RefreshCw size={15} /> Refresh account data
            </Button>
            <Button variant="danger" onClick={logout}>
              <LogOut size={15} /> Sign out
            </Button>
          </div>
        </Panel>

        {/* Edit + wallet */}
        <div className="space-y-5 lg:col-span-2">
          <Panel>
            <SectionHeader title="Edit profile" subtitle="Update your display name" />
            <form onSubmit={save} className="max-w-md space-y-4">
              <Field label="Display name" error={error}>
                <Input
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError('');
                  }}
                  placeholder="Your name"
                  maxLength={60}
                />
              </Field>
              <Button type="submit" loading={saving} disabled={name.trim() === user?.name}>
                {!saving && <Save size={15} />} Save changes
              </Button>
            </form>
          </Panel>

          <Panel>
            <SectionHeader
              title="Virtual wallet"
              subtitle="Independent paper-money account"
              action={
                <Button variant="ghost" size="sm" onClick={() => reload(true)}>
                  <RefreshCw size={14} />
                </Button>
              }
            />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <WalletTile
                label="Available cash"
                value={wallet ? formatINR(wallet.balance) : '—'}
                tone="brand"
              />
              <WalletTile
                label="Starting balance"
                value={formatINR(INITIAL_BALANCE, { decimals: 0 })}
              />
              <WalletTile
                label="Total P/L"
                value={summary ? formatINR(summary.totalPnl) : '—'}
                tone={summary?.totalPnl >= 0 ? 'up' : 'down'}
                sub={summary ? formatPercent(summary.totalPnlPct) : undefined}
              />
              <WalletTile
                label="Realised P/L"
                value={summary ? formatINR(summary.realizedPnl) : '—'}
                tone={summary?.realizedPnl > 0 ? 'up' : summary?.realizedPnl < 0 ? 'down' : 'default'}
                sub="from closed trades"
              />
            </div>

            <p className="mt-4 rounded-lg border border-line bg-base p-3 text-[11px] leading-relaxed text-muted">
              StockSmart is a paper-trading classroom. Balances shown here are virtual units used
              for learning — they hold no monetary value and cannot be deposited or withdrawn.
            </p>
          </Panel>

          <Panel>
            <SectionHeader title="Preferences" subtitle="Appearance and session" />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-ink">Theme</p>
                <p className="text-xs text-muted">
                  Currently using the {theme} interface across the app.
                </p>
              </div>
              <Button variant="secondary" onClick={toggleTheme}>
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                Switch to {theme === 'dark' ? 'light' : 'dark'}
              </Button>
            </div>

            <div className="mt-4 border-t border-line pt-4">
              <p className="text-sm font-semibold text-ink">Security</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Your session is a signed JWT stored in this browser. Passwords are hashed with
                bcrypt on the server, and Google ID tokens are verified backend-side before any
                session is issued.
              </p>
              <DataSourceNote source="simulated" className="mt-3" />
            </div>
          </Panel>
        </div>
      </div>

      <p className={cn('text-center text-[11px] text-muted')}>
        {APP_NAME} v1.0.0 · Educational paper-trading platform · Not investment advice
      </p>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon size={15} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-wide text-muted">{label}</span>
        <span className="block truncate font-medium text-ink">{value}</span>
      </span>
    </div>
  );
}

function WalletTile({ label, value, sub, tone = 'default' }) {
  const toneClass =
    tone === 'up'
      ? 'text-up'
      : tone === 'down'
        ? 'text-down'
        : tone === 'brand'
          ? 'text-brand'
          : 'text-ink';

  return (
    <div className="rounded-lg border border-line bg-base p-3.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className={cn('mt-1 text-lg font-extrabold tabular', toneClass)}>{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-muted tabular">{sub}</p>}
    </div>
  );
}
