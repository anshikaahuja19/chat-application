import { createContext, useContext, useMemo, useState } from 'react';

// Holds the current user's display name for the whole app.
// Kept in memory only: the name is cleared when the app restarts.
const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [username, setUsername] = useState('');

  const value = useMemo(
    () => ({
      username,
      login: (name) => setUsername(name.trim()),
      logout: () => setUsername(''),
    }),
    [username],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error('useUser must be used inside <UserProvider>');
  }
  return ctx;
}
