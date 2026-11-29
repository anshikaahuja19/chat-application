import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { socketRequest } from '../services/socketRequest';
import { useSession } from './SessionContext';
import { useSocket } from './SocketContext';

// App-wide chat state, kept live by socket events so every screen agrees:
//   chats       the chat list (newest first) with last message + unread count
//   presence    who is online / when they were last seen
//   typing      which conversations show "typing…"
const ChatsContext = createContext(null);

const TYPING_TIMEOUT_MS = 5000; // hide "typing…" if the stop event never arrives

const sortChats = (list) => [...list].sort((a, b) => b.lastMessage.createdAt - a.lastMessage.createdAt);

export function ChatsProvider({ children }) {
  const { user } = useSession();
  const { socket, status } = useSocket();

  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [presence, setPresence] = useState({}); // userId -> { online, lastSeenAt }
  const [typing, setTyping] = useState({}); // conversationId -> true/false

  const chatsRef = useRef(chats);
  chatsRef.current = chats;
  const activeConversationRef = useRef(null); // the chat currently on screen
  const typingTimers = useRef({});

  const refresh = useCallback(async () => {
    if (!socket || status !== 'connected') return;
    try {
      const res = await socketRequest(socket, 'chats:list');
      setChats(res.chats);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [socket, status]);

  // Load on login and again after every reconnect (we may have missed events).
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Forget everything on logout.
  useEffect(() => {
    if (user) return;
    setChats([]);
    setPresence({});
    setTyping({});
    setLoading(true);
    setError(null);
  }, [user]);

  useEffect(() => {
    if (!socket || !user) return undefined;
    const timers = typingTimers.current;

    const setTypingFor = (conversationId, isTyping) => {
      clearTimeout(timers[conversationId]);
      setTyping((prev) => ({ ...prev, [conversationId]: isTyping }));
      if (isTyping) {
        timers[conversationId] = setTimeout(
          () => setTyping((prev) => ({ ...prev, [conversationId]: false })),
          TYPING_TIMEOUT_MS,
        );
      }
    };

    const onMessage = (message) => {
      // A chat we don't know yet (someone messaged us first): reload the list.
      if (!chatsRef.current.some((c) => c.id === message.conversationId)) {
        refresh();
        return;
      }
      const fromOther = message.senderId !== user.id;
      if (fromOther) setTypingFor(message.conversationId, false); // they hit send
      const countsAsUnread = fromOther && activeConversationRef.current !== message.conversationId;

      setChats((prev) =>
        sortChats(
          prev.map((chat) =>
            chat.id === message.conversationId
              ? { ...chat, lastMessage: message, unreadCount: chat.unreadCount + (countsAsUnread ? 1 : 0) }
              : chat,
          ),
        ),
      );
    };

    // ✓✓ / blue ✓✓ on the last-message preview
    const onStatus = ({ conversationId, messageIds, deliveredAt, readAt }) => {
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === conversationId && messageIds.includes(chat.lastMessage.id)
            ? {
                ...chat,
                lastMessage: {
                  ...chat.lastMessage,
                  deliveredAt: chat.lastMessage.deliveredAt ?? deliveredAt,
                  readAt: readAt ?? chat.lastMessage.readAt,
                },
              }
            : chat,
        ),
      );
    };

    const onPresence = ({ userId, online, lastSeenAt }) => {
      setPresence((prev) => ({ ...prev, [userId]: { online, lastSeenAt } }));
    };

    const onTyping = ({ conversationId, isTyping }) => setTypingFor(conversationId, isTyping);

    socket.on('message:new', onMessage);
    socket.on('message:status', onStatus);
    socket.on('presence', onPresence);
    socket.on('typing', onTyping);
    return () => {
      socket.off('message:new', onMessage);
      socket.off('message:status', onStatus);
      socket.off('presence', onPresence);
      socket.off('typing', onTyping);
      Object.values(timers).forEach(clearTimeout);
    };
  }, [socket, user, refresh]);

  // Live online/last-seen for a contact; falls back to what the server sent
  // with the contact until a presence event arrives.
  const contactStatus = useCallback(
    (contact) =>
      presence[contact.id] ?? { online: Boolean(contact.online), lastSeenAt: contact.lastSeenAt ?? null },
    [presence],
  );

  const isTyping = useCallback((conversationId) => Boolean(typing[conversationId]), [typing]);

  // The chat screen calls this on open (and with null on close) so messages
  // arriving in the open chat don't count as unread.
  const setActiveConversation = useCallback((conversationId) => {
    activeConversationRef.current = conversationId;
    if (conversationId) {
      setChats((prev) => prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)));
    }
  }, []);

  const value = useMemo(
    () => ({ chats, loading, error, refresh, contactStatus, isTyping, setActiveConversation }),
    [chats, loading, error, refresh, contactStatus, isTyping, setActiveConversation],
  );

  return <ChatsContext.Provider value={value}>{children}</ChatsContext.Provider>;
}

export function useChats() {
  const ctx = useContext(ChatsContext);
  if (!ctx) {
    throw new Error('useChats must be used inside <ChatsProvider>');
  }
  return ctx;
}
