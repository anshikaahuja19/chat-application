import { randomUUID } from 'node:crypto';

// Keeps recent messages per room in memory. Everything is lost when the
// server restarts — fine for this project; swap for a database later.
export function createMessageStore({ historyLimit }) {
  const byRoom = new Map();

  const listFor = (roomId) => {
    if (!byRoom.has(roomId)) byRoom.set(roomId, []);
    return byRoom.get(roomId);
  };

  return {
    add({ roomId, user, text }) {
      const message = {
        id: randomUUID(),
        roomId,
        user,
        text,
        createdAt: Date.now(),
      };
      const list = listFor(roomId);
      list.push(message);
      // drop the oldest messages once the cap is reached
      if (list.length > historyLimit) list.splice(0, list.length - historyLimit);
      return message;
    },

    // Oldest first, so the app can render them in order.
    history(roomId) {
      return [...listFor(roomId)];
    },

    last(roomId) {
      const list = listFor(roomId);
      return list[list.length - 1] ?? null;
    },
  };
}
