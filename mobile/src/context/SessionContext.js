import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import * as api from '../services/api';
import { clearSession, loadSession, saveSession } from '../services/sessionStorage';

// Who is logged in, and their login token.
//
// On launch the saved session is restored from the Keychain, so you stay
// logged in. The server is then asked "who am I?": if it says the token is
// no longer valid (401) you are logged out; if the server is just unreachable
// you stay logged in and the app reconnects when it's back.
const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null); // { token, user }
  const [restoring, setRestoring] = useState(true);

  const logout = useCallback(async () => {
    setSession(null);
    await clearSession().catch(() => {});
  }, []);

  const startSession = useCallback(async ({ token, user }) => {
    await saveSession({ token, user });
    setSession({ token, user });
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await loadSession();
        if (!active || !saved) return;
        if (saved.user) setSession(saved); // open straight away with the cached profile

        try {
          const { user } = await api.fetchMe(saved.token);
          if (!active) return;
          setSession({ token: saved.token, user });
          await saveSession({ token: saved.token, user });
        } catch (err) {
          if (!active) return;
          if (err.status === 401 || !saved.user) await logout();
        }
      } catch {
        // Keychain unreadable: start logged out
      } finally {
        if (active) setRestoring(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [logout]);

  const login = useCallback(
    async (username, password) => startSession(await api.login(username, password)),
    [startSession],
  );

  const signup = useCallback(async (details) => startSession(await api.signup(details)), [startSession]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      restoring,
      login,
      signup,
      logout,
    }),
    [session, restoring, login, signup, logout],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used inside <SessionProvider>');
  }
  return ctx;
}
