import { useCallback, useEffect, useRef, useState } from 'react';

import { useChats } from '../context/ChatsContext';
import { useSession } from '../context/SessionContext';
import { useSocket } from '../context/SocketContext';
import { socketRequest } from '../services/socketRequest';

// Adds or updates a message, keeping the list in id order. A sent message
// arrives twice (send acknowledgement + broadcast) and must appear once.
const upsert = (list, message) => {
  if (list.some((m) => m.id === message.id)) {
    return list.map((m) => (m.id === message.id ? { ...m, ...message } : m));
  }
  return [...list, message].sort((a, b) => a.id - b.id);
};

// Everything the chat screen needs for a conversation with one contact.
export function useChat(contactId) {
  const { socket } = useSocket();
  const { user } = useSession();
  const { setActiveConversation } = useChats();

  const [chat, setChat] = useState(null); // { id, contact }
  const [messages, setMessages] = useState([]); // oldest first
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState(null);
  const conversationIdRef = useRef(null);

  useEffect(() => {
    if (!socket || !contactId || !user) return undefined;
    let active = true;

    // Opens the chat (creating it on first use) and marks it as read.
    // Runs again after a reconnect to catch up on anything missed.
    const open = async () => {
      try {
        const res = await socketRequest(socket, 'chat:open', { contactId });
        if (!active) return;
        conversationIdRef.current = res.chat.id;
        setChat(res.chat);
        setMessages(res.messages);
        setHasMore(res.hasMore);
        setError(null);
        setActiveConversation(res.chat.id);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    const onMessage = (message) => {
      if (message.conversationId !== conversationIdRef.current) return;
      setMessages((prev) => upsert(prev, message));
      // We're looking at this chat, so their message is read right away (blue ticks for them).
      if (message.senderId !== user.id) {
        socket.emit('messages:read', { conversationId: message.conversationId });
      }
    };

    // ✓✓ delivered / blue ✓✓ read for messages we sent
    const onStatus = ({ conversationId, messageIds, deliveredAt, readAt }) => {
      if (conversationId !== conversationIdRef.current) return;
      const ids = new Set(messageIds);
      setMessages((prev) =>
        prev.map((m) =>
          ids.has(m.id)
            ? { ...m, deliveredAt: m.deliveredAt ?? deliveredAt, readAt: readAt ?? m.readAt }
            : m,
        ),
      );
    };

    socket.on('message:new', onMessage);
    socket.on('message:status', onStatus);
    socket.on('connect', open);
    if (socket.connected) open();

    return () => {
      active = false;
      socket.off('message:new', onMessage);
      socket.off('message:status', onStatus);
      socket.off('connect', open);
      conversationIdRef.current = null;
      setActiveConversation(null);
    };
  }, [socket, contactId, user, setActiveConversation]);

  // Called when you scroll to the top: loads the previous page of messages.
  const loadOlder = useCallback(async () => {
    if (!hasMore || loadingOlder || !chat || messages.length === 0) return;
    setLoadingOlder(true);
    try {
      const res = await socketRequest(socket, 'messages:history', {
        conversationId: chat.id,
        beforeId: messages[0].id,
      });
      setMessages((prev) => res.messages.reduce(upsert, prev));
      setHasMore(res.hasMore);
    } catch {
      // keep what we have; scrolling up again retries
    } finally {
      setLoadingOlder(false);
    }
  }, [socket, chat, messages, hasMore, loadingOlder]);

  // Throws if sending fails, so the input can keep the text.
  const sendMessage = useCallback(
    async (text) => {
      if (!chat) throw new Error('Chat is still loading');
      const res = await socketRequest(socket, 'message:send', { conversationId: chat.id, text });
      setMessages((prev) => upsert(prev, res.message));
    },
    [socket, chat],
  );

  // Tell the other person we started / stopped typing (fire and forget).
  const sendTyping = useCallback(
    (isTyping) => {
      if (chat && socket?.connected) socket.emit('typing', { conversationId: chat.id, isTyping });
    },
    [socket, chat],
  );

  return { chat, messages, hasMore, loading, loadingOlder, error, loadOlder, sendMessage, sendTyping };
}
