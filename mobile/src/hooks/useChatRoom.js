import { useCallback, useEffect, useState } from 'react';

import { useSocket } from '../context/SocketContext';
import { socketRequest } from '../services/socketRequest';

// Adds a message unless we already have it. A sent message can arrive twice
// (once in the send acknowledgement, once as the room broadcast).
const addUnique = (list, message) =>
  list.some((m) => m.id === message.id) ? list : [...list, message];

// Everything the chat screen needs for one room:
// joins on open, re-joins after a reconnect, listens for new messages and
// the online list, and leaves when the screen closes.
export function useChatRoom(roomId) {
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!socket || !roomId) return undefined;
    let active = true;

    const join = async () => {
      try {
        const res = await socketRequest(socket, 'room:join', { roomId });
        if (!active) return;
        // the server's history is the source of truth after (re)joining
        setMessages(res.history);
        setUsers(res.users);
        setError(null);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    const onMessage = (message) => {
      if (message.roomId === roomId) setMessages((prev) => addUnique(prev, message));
    };
    const onUsers = (data) => {
      if (data.roomId === roomId) setUsers(data.users);
    };

    socket.on('message:new', onMessage);
    socket.on('room:users', onUsers);
    // after a reconnect the server has forgotten our rooms, so join again
    socket.on('connect', join);
    if (socket.connected) join();

    return () => {
      active = false;
      socket.off('message:new', onMessage);
      socket.off('room:users', onUsers);
      socket.off('connect', join);
      if (socket.connected) socket.emit('room:leave', { roomId });
    };
  }, [socket, roomId]);

  // Throws if the message could not be sent, so the caller can keep the text.
  const sendMessage = useCallback(
    async (text) => {
      const res = await socketRequest(socket, 'message:send', { roomId, text });
      setMessages((prev) => addUnique(prev, res.message));
    },
    [socket, roomId],
  );

  return { messages, users, loading, error, sendMessage };
}
