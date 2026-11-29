// Tracks who is online. One person can be connected from several devices,
// so we count connections per user. Kept in memory: after a restart everyone
// is offline until they reconnect, which is exactly right.
export function createPresence() {
  const connections = new Map(); // userId -> number of open sockets

  return {
    // Returns true if this connection made the user go from offline to online.
    connect(userId) {
      const count = (connections.get(userId) ?? 0) + 1;
      connections.set(userId, count);
      return count === 1;
    },

    // Returns true if this was the user's last connection (now offline).
    disconnect(userId) {
      const count = (connections.get(userId) ?? 1) - 1;
      if (count <= 0) {
        connections.delete(userId);
        return true;
      }
      connections.set(userId, count);
      return false;
    },

    isOnline(userId) {
      return connections.has(userId);
    },
  };
}
