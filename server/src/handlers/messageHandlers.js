import { ROOMS } from '../data/rooms.js';
import { validateMessageText, validateRoomId } from '../validation.js';
import { asObject, safeAck } from './helpers.js';

// Events:
//   message:send ({ roomId, text }) -> ack { ok, message }
//   broadcasts   message:new (message) to everyone in the room, sender included
export function registerMessageHandlers(io, socket, { store }) {
  socket.on('message:send', (payload, ack) => {
    const reply = safeAck(ack);
    const { roomId, text } = asObject(payload);

    const room = validateRoomId(roomId, ROOMS);
    if (!room.ok) return reply({ ok: false, error: room.error });

    if (!socket.rooms.has(room.value)) {
      return reply({ ok: false, error: 'Join the room before sending messages' });
    }

    const body = validateMessageText(text);
    if (!body.ok) return reply({ ok: false, error: body.error });

    const message = store.add({ roomId: room.value, user: socket.data.username, text: body.value });
    io.to(room.value).emit('message:new', message);
    reply({ ok: true, message });
  });
}
