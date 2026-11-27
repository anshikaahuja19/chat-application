import { ROOMS } from '../data/rooms.js';
import { validateRoomId } from '../validation.js';
import { asObject, broadcastUsers, safeAck, usersInRoom } from './helpers.js';

// Events:
//   rooms:list  ()            -> ack { ok, rooms: [{ id, name, description, lastMessage, onlineCount }] }
//   room:join   ({ roomId })  -> ack { ok, history, users }   + broadcasts room:users
//   room:leave  ({ roomId })  -> ack { ok }                   + broadcasts room:users
export function registerRoomHandlers(io, socket, { store }) {
  socket.on('rooms:list', (_payload, ack) => {
    // allow both emit('rooms:list', cb) and emit('rooms:list', {}, cb)
    const reply = safeAck(typeof _payload === 'function' ? _payload : ack);
    const rooms = ROOMS.map((room) => ({
      ...room,
      lastMessage: store.last(room.id),
      onlineCount: usersInRoom(io, room.id).length,
    }));
    reply({ ok: true, rooms });
  });

  socket.on('room:join', (payload, ack) => {
    const reply = safeAck(ack);
    const room = validateRoomId(asObject(payload).roomId, ROOMS);
    if (!room.ok) return reply({ ok: false, error: room.error });

    socket.join(room.value);
    reply({ ok: true, history: store.history(room.value), users: usersInRoom(io, room.value) });
    broadcastUsers(io, room.value);
  });

  socket.on('room:leave', (payload, ack) => {
    const reply = safeAck(ack);
    const room = validateRoomId(asObject(payload).roomId, ROOMS);
    if (!room.ok) return reply({ ok: false, error: room.error });

    socket.leave(room.value);
    reply({ ok: true });
    broadcastUsers(io, room.value);
  });

  // Socket.IO removes the socket from its rooms on disconnect; remember them
  // first so the people left behind get an updated user list.
  let roomsBeforeDisconnect = [];
  socket.on('disconnecting', () => {
    roomsBeforeDisconnect = [...socket.rooms].filter((id) => id !== socket.id);
  });
  socket.on('disconnect', () => {
    roomsBeforeDisconnect.forEach((roomId) => broadcastUsers(io, roomId));
  });
}
