import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';

import { useSocket } from '../context/SocketContext';
import { socketRequest } from '../services/socketRequest';

// Loads the room list (with last message and online count) from the server.
// Refreshes whenever the screen comes into focus or the connection returns.
export function useRooms() {
  const { socket, status } = useSocket();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (status !== 'connected') return;
    try {
      const res = await socketRequest(socket, 'rooms:list');
      setRooms(res.rooms);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [socket, status]);

  // re-runs when the screen is focused, and when `load` changes (i.e. on reconnect)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { rooms, loading, refreshing, error, refresh };
}
