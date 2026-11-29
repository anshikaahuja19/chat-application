import { markDeliveredTo } from '../repositories/messages.js';
import { updateLastSeen } from '../repositories/users.js';
import { userRoom } from './helpers.js';

// Emits:
//   presence       { userId, online, lastSeenAt }            to everyone
//   message:status { conversationId, messageIds, deliveredAt } to senders whose
//                  messages were waiting for this user (✓ -> ✓✓)
export async function handlePresence(io, socket, { pool, presence }) {
  const me = socket.data.user;
  socket.join(userRoom(me.id));

  if (presence.connect(me.id)) {
    socket.broadcast.emit('presence', { userId: me.id, online: true, lastSeenAt: me.lastSeenAt });
  }

  socket.on('disconnect', async () => {
    if (!presence.disconnect(me.id)) return; // still connected on another device
    try {
      const lastSeenAt = await updateLastSeen(pool, me.id);
      io.emit('presence', { userId: me.id, online: false, lastSeenAt });
    } catch (err) {
      console.error('Failed to update last seen:', err.message);
    }
  });

  // Everything sent while this user was offline is now delivered.
  try {
    const delivered = await markDeliveredTo(pool, me.id);
    const bySenderAndChat = Map.groupBy(delivered, (m) => `${m.senderId}:${m.conversationId}`);
    for (const messages of bySenderAndChat.values()) {
      const { senderId, conversationId, deliveredAt } = messages[0];
      io.to(userRoom(senderId)).emit('message:status', {
        conversationId,
        messageIds: messages.map((m) => m.id),
        deliveredAt,
      });
    }
  } catch (err) {
    console.error('Failed to mark messages delivered:', err.message);
  }
}
