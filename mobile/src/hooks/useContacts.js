import { useCallback, useEffect, useState } from 'react';

import { useSocket } from '../context/SocketContext';
import { socketRequest } from '../services/socketRequest';

// Everyone you can message (all dummy contacts except you), A–Z.
export function useContacts() {
  const { socket, status } = useSocket();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (status !== 'connected') return;
    try {
      const res = await socketRequest(socket, 'contacts:list');
      setContacts(res.contacts);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [socket, status]);

  useEffect(() => {
    load();
  }, [load]);

  return { contacts, loading, error, reload: load };
}
