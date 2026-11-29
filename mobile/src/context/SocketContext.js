import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';

import { SERVER_URL } from '../config';
import { useSession } from './SessionContext';

// One Socket.IO connection for the whole app.
// It opens when you log in (sending your login token) and closes when you log out.
//
// status: 'disconnected' | 'connecting' | 'connected'
const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, logout } = useSession();
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState('disconnected');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) return undefined;

    const s = io(SERVER_URL, {
      auth: { token },
      // React Native supports WebSocket natively; skip HTTP long-polling.
      transports: ['websocket'],
    });

    setSocket(s);
    setStatus('connecting');
    setError(null);

    s.on('connect', () => {
      setStatus('connected');
      setError(null);
    });

    s.on('disconnect', (reason) => {
      // 'io client disconnect' means we closed it on purpose (logout).
      // Anything else: Socket.IO will reconnect automatically.
      setStatus(reason === 'io client disconnect' ? 'disconnected' : 'connecting');
    });

    s.on('connect_error', (err) => {
      if (s.active) {
        // temporary problem (server down, no network): it keeps retrying
        setStatus('connecting');
        setError(`Can't reach the server at ${SERVER_URL}`);
      } else {
        // the server refused us. If it's our token (expired, or the account
        // is gone), log out so the Login screen appears.
        setStatus('disconnected');
        setError(err.message);
        if (err.message === 'Please log in again') logout();
      }
    });

    return () => {
      s.removeAllListeners();
      s.disconnect();
      setSocket(null);
      setStatus('disconnected');
      setError(null);
    };
  }, [token, logout]);

  const value = useMemo(() => ({ socket, status, error }), [socket, status, error]);

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used inside <SocketProvider>');
  }
  return ctx;
}
