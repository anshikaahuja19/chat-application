import { createContext, useContext, useMemo, useState } from 'react';

// Who is logged in: one of the dummy contacts picked on the Login screen.
// Kept in memory only, so you pick again after the app restarts.
const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);

  const value = useMemo(
    () => ({
      user,
      login: (contact) => setUser(contact),
      logout: () => setUser(null),
    }),
    [user],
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
