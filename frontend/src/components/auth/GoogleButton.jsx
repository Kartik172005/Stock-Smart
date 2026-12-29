import { useEffect, useRef, useState } from 'react';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const SCRIPT_ID = 'google-gsi-script';

/**
 * Loads Google Identity Services on demand and renders the official
 * sign-in button. The resulting ID token is verified on the backend.
 * Returns { configured, ready } - when not configured the button hides itself.
 */
export default function GoogleButton({ onSuccess, onError, label = 'signin_with' }) {
  const containerRef = useRef(null);
  const [ready, setReady] = useState(false);

  const configured = Boolean(CLIENT_ID);

  useEffect(() => {
    if (!configured) return undefined;

    const initialize = () => {
      if (!window.google?.accounts?.id) return;
      try {
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => {
            if (response?.credential) onSuccess?.(response.credential);
            else onError?.('Google sign-in returned no credential.');
          },
          auto_select: false,
        });
        setReady(true);
      } catch (error) {
        onError?.('Could not initialise Google sign-in.');
      }
    };

    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      initialize();
      return undefined;
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initialize;
    script.onerror = () => onError?.('Failed to load Google sign-in.');
    document.head.appendChild(script);

    return undefined;
  }, [configured, onError, onSuccess]);

  useEffect(() => {
    if (!ready || !containerRef.current || !window.google?.accounts?.id) return;
    containerRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(containerRef.current, {
      theme: 'outline',
      size: 'medium',
      width: 320,
      text: label,
      shape: 'rectangular',
    });
  }, [ready, label]);

  if (!configured) return null;

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={containerRef} className="min-h-[44px]" />
      <p className="text-[11px] text-muted">Google tokens are verified on the server.</p>
    </div>
  );
}
