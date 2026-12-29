import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AppLayout from './layout/AppLayout';
import { PageLoader } from './components/ui/States';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Market from './pages/Market';
import StockDetail from './pages/StockDetail';
import Portfolio from './pages/Portfolio';
import Transactions from './pages/Transactions';
import RiskAnalysis from './pages/RiskAnalysis';
import Learning from './pages/Learning';
import LessonDetail from './pages/LessonDetail';
import Quiz from './pages/Quiz';
import Leaderboard from './pages/Leaderboard';
import Watchlist from './pages/Watchlist';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

/** Blocks private routes until the session has been restored. */
function RequireAuth() {
  const { user, booting } = useAuth();
  const location = useLocation();

  if (booting) return <PageLoader label="Restoring your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}

/** Keeps signed-in users away from the auth screens. */
function RedirectIfAuthed({ children }) {
  const { user, booting } = useAuth();
  const location = useLocation();

  if (booting) return <PageLoader label="Restoring your session…" />;
  if (user) {
    const target = location.state?.from?.pathname || '/dashboard';
    return <Navigate to={target} replace />;
  }
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route
            path="/login"
            element={
              <RedirectIfAuthed>
                <Login />
              </RedirectIfAuthed>
            }
          />
          <Route
            path="/register"
            element={
              <RedirectIfAuthed>
                <Register />
              </RedirectIfAuthed>
            }
          />

          <Route element={<RequireAuth />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/market" element={<Market />} />
            <Route path="/market/:symbol" element={<StockDetail />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/risk" element={<RiskAnalysis />} />
            <Route path="/learning" element={<Learning />} />
            <Route path="/learning/quiz/:slug" element={<Quiz />} />
            <Route path="/learning/:slug" element={<LessonDetail />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}
