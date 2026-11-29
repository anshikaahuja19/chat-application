import { getConversationForMember, getOrCreateConversation, listChats } from '../repositories/conversations.js';
import { listMessages, markConversationRead } from '../repositories/messages.js';
import { getUser } from '../repositories/users.js';
import { validateId } from '../validation.js';
import { ClientError, handler, required, userRoom } from './helpers.js';

// Tells the senders of `messages` that they were read (blue ticks).
export function notifyRead(io, messages) {
  if (messages.length === 0) return;
  const { conversationId, senderId, readAt } = messages[0]; // all from the other person
  io.to(userRoom(senderId)).emit('message:status', {
    conversationId,
    messageIds: messages.map((m) => m.id),
    deliveredAt: readAt,
    readAt,
  });
}

// Events:
//   chats:list       ()                          -> { ok, chats: [{ id, contact, lastMessage, unreadCount }] }
//   chat:open        ({ contactId })             -> { ok, chat: { id, contact }, messages, hasMore }
//   messages:history ({ conversationId, beforeId }) -> { ok, messages, hasMore }
//   messages:read    ({ conversationId })        -> { ok, count }
//   typing           ({ conversationId, isTyping }) -> forwarded to the other person as `typing`
export function registerChatHandlers(io, socket, { pool, presence, messagePageSize }) {
  const me = socket.data.user;
  const withPresence = (user) => ({ ...user, online: presence.isOnline(user.id) });

  const requireMembership = async (conversationIdInput) => {
    const conversationId = required(validateId(conversationIdInput, 'conversation'));
    const conversation = await getConversationForMember(pool, conversationId, me.id);
    if (!conversation) throw new ClientError('Conversation not found');
    return conversation;
  };

  socket.on(
    'chats:list',
    handler(async () => {
      const chats = await listChats(pool, me.id);
      return { chats: chats.map((chat) => ({ ...chat, contact: withPresence(chat.contact) })) };
    }),
  );

  // Opening a chat also marks everything in it as read.
  socket.on(
    'chat:open',
    handler(async ({ contactId }) => {
      const id = required(validateId(contactId, 'contact'));
      if (id === me.id) throw new ClientError("You can't chat with yourself");
      const contact = await getUser(pool, id);
      if (!contact) throw new ClientError('Contact not found');

      const conversationId = await getOrCreateConversation(pool, me.id, id);
      notifyRead(io, await markConversationRead(pool, conversationId, me.id));
      const page = await listMessages(pool, conversationId, { limit: messagePageSize });

      return { chat: { id: conversationId, contact: withPresence(contact) }, ...page };
    }),
  );

  socket.on(
    'messages:history',
    handler(async ({ conversationId, beforeId }) => {
      const conversation = await requireMembership(conversationId);
      const before = beforeId == null ? null : required(validateId(beforeId, 'message'));
      return listMessages(pool, conversation.id, { beforeId: before, limit: messagePageSize });
    }),
  );

  // Sent by the app while the chat is open and new messages arrive.
  socket.on(
    'messages:read',
    handler(async ({ conversationId }) => {
      const conversation = await requireMembership(conversationId);
      const updated = await markConversationRead(pool, conversation.id, me.id);
      notifyRead(io, updated);
      return { count: updated.length };
    }),
  );

  socket.on(
    'typing',
    handler(async ({ conversationId, isTyping }) => {
      const conversation = await requireMembership(conversationId);
      io.to(userRoom(conversation.otherUserId)).emit('typing', {
        conversationId: conversation.id,
        userId: me.id,
        isTyping: isTyping === true,
      });
      return {};
    }),
  );
}
