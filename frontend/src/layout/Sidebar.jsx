import { NavLink } from 'react-router-dom';
import {
  ArrowLeftRight,
  Briefcase,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  Star,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { NAV_SECTIONS, APP_NAME } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/format';

const ICONS = {
  LayoutDashboard,
  TrendingUp,
  Star,
  Briefcase,
  ArrowLeftRight,
  ShieldAlert,
  GraduationCap,
  Trophy,
};

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white shadow-glow">
        <TrendingUp size={19} aria-hidden="true" />
      </span>
      <div className="leading-tight">
        <p className="text-[15px] font-extrabold tracking-tight text-ink">{APP_NAME}</p>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
          Paper trading simulator
        </p>
      </div>
    </div>
  );
}

function NavItem({ to, label, icon: Icon, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
          isActive
            ? 'bg-brand/12 text-brand'
            : 'text-muted hover:bg-line/60 hover:text-ink'
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand transition-all',
              isActive ? 'opacity-100' : 'opacity-0'
            )}
            aria-hidden="true"
          />
          <Icon size={17} aria-hidden="true" className="shrink-0" />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  );
}

/**
 * Primary navigation. Rendered as a fixed sidebar on desktop and as an
 * off-canvas drawer on mobile (controlled by `open` / `onClose`).
 */
export default function Sidebar({ open, onClose }) {
  const { user, wallet, logout } = useAuth();

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-card transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center justify-between px-4 pb-4 pt-5">
          <Brand />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-muted hover:bg-line/70 hover:text-ink lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 scrollbar-none">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-muted/80">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavItem
                    key={item.to}
                    {...item}
                    // NAV_SECTIONS stores icon *names* (strings) so constants.js
                    // stays plain data; resolve to the actual lucide component.
                    icon={ICONS[item.icon]}
                    onClick={onClose}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Virtual account footer */}
        <div className="border-t border-line p-3">
          <div className="mb-2 rounded-lg bg-brand/8 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
              Available virtual cash
            </p>
            <p className="mt-0.5 text-lg font-bold text-ink tabular">
              {wallet
                ? `₹${wallet.balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                : '—'}
            </p>
            <p className="text-[11px] text-muted">Paper money only · no real funds</p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <NavLink
              to="/profile"
              onClick={onClose}
              className="flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-line/60"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand/15 text-xs font-bold text-brand">
                {(user?.name || '?').slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink">
                  {user?.name || 'Learner'}
                </span>
                <span className="block truncate text-[11px] text-muted">{user?.email}</span>
              </span>
            </NavLink>

            <button
              type="button"
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-2 text-muted transition-colors hover:bg-down-soft hover:text-down"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
