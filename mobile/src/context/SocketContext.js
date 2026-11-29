import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';

import { SERVER_URL } from '../config';
import { useSession } from './SessionContext';

// One Socket.IO connection for the whole app.
// It opens when you pick a contact to log in as, and closes when you log out.
//
// status: 'disconnected' | 'connecting' | 'connected'
const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useSession();
  const userId = user?.id;
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState('disconnected');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!userId) return undefined;

    const s = io(SERVER_URL, {
      auth: { userId },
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
        // the server refused us (e.g. unknown user): no automatic retry
        setStatus('disconnected');
        setError(err.message);
      }
    });

    return () => {
      s.removeAllListeners();
      s.disconnect();
      setSocket(null);
      setStatus('disconnected');
      setError(null);
    };
  }, [userId]);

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
