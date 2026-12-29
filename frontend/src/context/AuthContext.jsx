import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/endpoints';
import { getToken, setToken } from '../services/api';

const AuthContext = createContext(null);

/**
 * Holds the signed-in learner, their virtual wallet and all auth actions.
 * The JWT lives in localStorage; the profile is always re-fetched from the
 * backend on boot so the UI never shows stale or hardcoded balances.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [booting, setBooting] = useState(Boolean(getToken()));
  const [error, setError] = useState('');

  const applySession = useCallback((data) => {
    if (data?.token) setToken(data.token);
    setUser(data?.user || null);
    setWallet(data?.wallet || null);
    setError('');
    return data;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!getToken()) return null;
    try {
      const data = await authApi.profile();
      setUser(data.user);
      if (data.wallet) setWallet(data.wallet);
      return data;
    } catch (err) {
      if (err.status === 401) setToken(null);
      return null;
    }
  }, []);

  // Boot: restore session from the stored token.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getToken()) {
        setBooting(false);
        return;
      }
      const data = await refreshProfile();
      if (!cancelled && !data) setUser(null);
      if (!cancelled) setBooting(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshProfile]);

  // Global 401 handler (expired / revoked token).
  useEffect(() => {
    const onExpired = () => {
      setToken(null);
      setUser(null);
      setWallet(null);
      setError('Your session expired. Please sign in again.');
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = useCallback(
    async (email, password) => applySession(await authApi.login({ email, password })),
    [applySession]
  );

  const register = useCallback(
    async (payload) => applySession(await authApi.register(payload)),
    [applySession]
  );

  const loginWithGoogle = useCallback(
    async (idToken) => applySession(await authApi.google(idToken)),
    [applySession]
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setWallet(null);
    setError('');
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await authApi.updateProfile(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      wallet,
      booting,
      error,
      setError,
      isAuthenticated: Boolean(user),
      login,
      register,
      loginWithGoogle,
      logout,
      refreshProfile,
      updateProfile,
    }),
    [
      user,
      wallet,
      booting,
      error,
      login,
      register,
      loginWithGoogle,
      logout,
      refreshProfile,
      updateProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export default AuthContext;
