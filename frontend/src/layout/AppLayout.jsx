import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Briefcase,
  GraduationCap,
  LayoutDashboard,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { cn } from '../utils/format';

/** Route → header copy. */
const TITLES = {
  '/dashboard': ['Dashboard', 'Your virtual portfolio at a glance'],
  '/market': ['Stock Market', 'Indian equities · simulated pricing'],
  '/watchlist': ['Watchlist', 'Stocks you are tracking'],
  '/portfolio': ['Portfolio', 'Holdings, returns and allocation'],
  '/transactions': ['Transactions', 'Complete order history'],
  '/risk': ['Risk Analysis', 'Concentration and diversification insights'],
  '/learning': ['Learning Center', 'Lessons, quizzes and badges'],
  '/leaderboard': ['Leaderboard', 'Ranked by portfolio return %'],
  '/profile': ['Profile', 'Your account settings'],
};

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/market', label: 'Market', icon: TrendingUp },
  { to: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { to: '/learning', label: 'Learn', icon: GraduationCap },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy },
];

function titleFor(pathname) {
  if (pathname.startsWith('/market/')) return ['Stock Details', 'Quote, chart and order ticket'];
  if (pathname.startsWith('/learning/quiz/')) return ['Quiz', 'Test your understanding'];
  if (pathname.startsWith('/learning/')) return ['Lesson', 'Financial fundamentals'];
  return TITLES[pathname] || ['StockSmart', 'Virtual stock market simulator'];
}

/**
 * Authenticated application shell: fixed sidebar (drawer on mobile), sticky
 * top bar, content area and a bottom tab bar for small screens.
 */
export default function AppLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const [title, subtitle] = titleFor(location.pathname);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Scroll to top on navigation.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-base">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="lg:pl-[264px]">
        <Topbar onMenuClick={() => setMenuOpen(true)} title={title} subtitle={subtitle} />

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-6 sm:px-6 lg:pb-10">
          <div className="animate-fade-up" key={location.pathname}>
            {children}
          </div>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-5">
          {MOBILE_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition-colors',
                  isActive ? 'text-brand' : 'text-muted hover:text-ink'
                )
              }
            >
              <Icon size={19} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
