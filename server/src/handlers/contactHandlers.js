import { listContacts } from '../repositories/users.js';
import { handler } from './helpers.js';

// Events:
//   contacts:list () -> { ok, contacts: [User & { online }] }
export function registerContactHandlers(io, socket, { pool, presence }) {
  const me = socket.data.user;

  socket.on(
    'contacts:list',
    handler(async () => {
      const contacts = await listContacts(pool, me.id);
      return { contacts: contacts.map((c) => ({ ...c, online: presence.isOnline(c.id) })) };
    }),
  );
}
