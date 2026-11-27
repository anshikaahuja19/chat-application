// Clients may omit the acknowledgement callback; make calling it always safe.
export const safeAck = (ack) => (typeof ack === 'function' ? ack : () => {});

// Clients may send null, a string, etc. Always work with an object.
export const asObject = (payload) =>
  payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};

// Unique, sorted usernames of everyone currently connected to a room.
export function usersInRoom(io, roomId) {
  const socketIds = io.sockets.adapter.rooms.get(roomId) ?? new Set();
  const names = new Set();
  for (const id of socketIds) {
    const name = io.sockets.sockets.get(id)?.data.username;
    if (name) names.add(name);
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

export function broadcastUsers(io, roomId) {
  io.to(roomId).emit('room:users', { roomId, users: usersInRoom(io, roomId) });
}
