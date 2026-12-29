import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, SearchX } from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks';

export default function NotFound() {
  useDocumentTitle('Page not found');
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <div className="grid min-h-screen place-items-center bg-base px-6 py-16">
      <div className="max-w-md text-center animate-fade-up">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand/12 text-brand">
          <SearchX size={30} aria-hidden="true" />
        </span>

        <p className="mt-6 text-6xl font-extrabold tracking-tight text-ink">404</p>
        <h1 className="mt-2 text-xl font-bold text-ink">This page does not exist</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The link may be outdated, or the page was moved. Head back to your dashboard to continue
          practising.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}>
            <Home size={15} /> {isAuthenticated ? 'Dashboard' : 'Sign in'}
          </Button>
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={15} /> Go back
          </Button>
        </div>

        <Link
          to="/market"
          className="mt-6 inline-block text-xs font-semibold text-brand hover:underline"
        >
          Browse the stock market →
        </Link>
      </div>
    </div>
  );
}
