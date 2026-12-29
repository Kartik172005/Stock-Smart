import {
  BarChart3,
  GraduationCap,
  LineChart,
  Lock,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { APP_NAME } from '../../utils/constants';

const FEATURES = [
  { icon: Wallet, title: '₹1,00,000 virtual cash', text: 'Practise with paper money - zero financial risk.' },
  { icon: LineChart, title: 'Real market mechanics', text: 'Order tickets, average price, realised P/L and slippage-free fills.' },
  { icon: BarChart3, title: 'Portfolio analytics', text: 'Allocation, returns, concentration and diversification scoring.' },
  { icon: GraduationCap, title: 'Learn as you trade', text: '10 beginner lessons, quizzes and achievement badges.' },
  { icon: ShieldCheck, title: 'Built for students', text: 'Aligned with SDG 4 (Quality Education) and SDG 8.' },
  { icon: TrendingUp, title: 'Compete fairly', text: 'Leaderboards ranked by percentage return, not absolute profit.' },
];

/**
 * Two-column shell for the sign-in and sign-up screens.
 */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen bg-base lg:grid-cols-[1.05fr_1fr]">
      {/* Brand / marketing panel */}
      <section className="relative hidden overflow-hidden bg-[#0a1024] p-10 lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              'radial-gradient(700px 340px at 12% 8%, rgba(37,99,235,0.45), transparent 60%), radial-gradient(600px 380px at 85% 82%, rgba(16,185,129,0.28), transparent 65%)',
          }}
          aria-hidden="true"
        />

        <div className="relative">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white shadow-glow">
              <TrendingUp size={21} aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="text-lg font-extrabold text-white">{APP_NAME}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200/70">
                Virtual stock market simulator
              </p>
            </div>
          </div>

          <h1 className="mt-10 max-w-lg text-3xl font-extrabold leading-tight text-white xl:text-4xl">
            Learn investing the smart way — without risking a single rupee.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300">
            StockSmart gives every learner an independent virtual portfolio, live-feeling Indian
            market data, risk insights and a structured curriculum. It is a paper-trading
            classroom, not a brokerage — no real money ever moves here.
          </p>
        </div>

        <div className="relative grid gap-3 xl:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm transition-colors hover:border-white/25 hover:bg-white/10"
            >
              <div className="flex items-center gap-2">
                <Icon size={15} className="text-blue-300" aria-hidden="true" />
                <p className="text-[13px] font-semibold text-white">{title}</p>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-400">{text}</p>
            </div>
          ))}
        </div>

        <p className="relative flex items-center gap-2 text-[11px] text-slate-400">
          <Lock size={12} aria-hidden="true" />
          Passwords are bcrypt-hashed · JWT sessions · Google tokens verified server-side
        </p>
      </section>

      {/* Form panel */}
      <section className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md animate-fade-up">
          <div className="mb-7 flex items-center gap-2.5 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white">
              <TrendingUp size={21} aria-hidden="true" />
            </span>
            <p className="text-lg font-extrabold text-ink">{APP_NAME}</p>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-ink">{title}</h2>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>

          <div className="mt-7">{children}</div>

          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}

          <p className="mt-8 border-t border-line pt-5 text-center text-[11px] leading-relaxed text-muted">
            Educational paper-trading platform. Not investment advice. Simulated prices are clearly
            labelled and are never presented as live market data.
          </p>
        </div>
      </section>
    </div>
  );
}
