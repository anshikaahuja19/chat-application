import { getConversationForMember } from '../repositories/conversations.js';
import { insertMessage } from '../repositories/messages.js';
import { validateId, validateMessageText } from '../validation.js';
import { ClientError, handler, required, userRoom } from './helpers.js';

// Events:
//   message:send ({ conversationId, text }) -> { ok, message }
//   emits        message:new (message) to both people (all their devices)
export function registerMessageHandlers(io, socket, { pool, presence }) {
  const me = socket.data.user;

  socket.on(
    'message:send',
    handler(async ({ conversationId, text }) => {
      const id = required(validateId(conversationId, 'conversation'));
      const body = required(validateMessageText(text));

      const conversation = await getConversationForMember(pool, id, me.id);
      if (!conversation) throw new ClientError('Conversation not found');

      const message = await insertMessage(pool, {
        conversationId: conversation.id,
        senderId: me.id,
        text: body,
        // recipient connected right now = delivered immediately (✓✓)
        delivered: presence.isOnline(conversation.otherUserId),
      });

      io.to(userRoom(conversation.otherUserId)).to(userRoom(me.id)).emit('message:new', message);
      return { message };
    }),
  );
}
