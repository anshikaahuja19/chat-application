import { createServer as createHttpServer } from 'node:http';
import { Server } from 'socket.io';

import { registerChatHandlers } from './handlers/chatHandlers.js';
import { registerContactHandlers } from './handlers/contactHandlers.js';
import { registerMessageHandlers } from './handlers/messageHandlers.js';
import { handlePresence } from './handlers/presenceHandlers.js';
import { createPresence } from './presence.js';
import { getUser, listUsers } from './repositories/users.js';
import { validateId } from './validation.js';

const sendJson = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};

// Builds (but does not start) the HTTP + Socket.IO server.
// Kept separate from index.js so tests can start it on a random port.
export function createChatServer({ pool, corsOrigin = '*', messagePageSize = 50 }) {
  const presence = createPresence();

  // Plain HTTP for the two things needed before connecting:
  //   GET /health     -> { status: 'ok' } (also checks the database)
  //   GET /api/users  -> the dummy contacts to pick from on the login screen
  const httpServer = createHttpServer(async (req, res) => {
    if (req.method !== 'GET') return sendJson(res, 404, { error: 'Not found' });
    try {
      if (req.url === '/health') {
        await pool.query('SELECT 1');
        return sendJson(res, 200, { status: 'ok' });
      }
      if (req.url === '/api/users') {
        return sendJson(res, 200, { users: await listUsers(pool) });
      }
      return sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      console.error('HTTP error:', err.message);
      return sendJson(res, 503, { error: 'Database unavailable' });
    }
  });

  const io = new Server(httpServer, {
    cors: { origin: corsOrigin },
    maxHttpBufferSize: 16 * 1024, // 16 KB per event is plenty for chat text
  });

  // Every connection must say who it is: io(url, { auth: { userId } })
  io.use(async (socket, next) => {
    const id = validateId(socket.handshake.auth?.userId, 'user');
    if (!id.ok) return next(new Error('Pick a contact to log in as'));
    try {
      const user = await getUser(pool, id.value);
      if (!user) return next(new Error('Unknown user'));
      socket.data.user = user;
      next();
    } catch (err) {
      console.error('Auth error:', err.message);
      next(new Error('Server unavailable'));
    }
  });

  io.on('connection', (socket) => {
    const deps = { pool, presence, messagePageSize };
    // register event listeners first so nothing the client sends right
    // after connecting is missed, then do the async presence work
    registerContactHandlers(io, socket, deps);
    registerChatHandlers(io, socket, deps);
    registerMessageHandlers(io, socket, deps);
    handlePresence(io, socket, deps);
  });

  return { httpServer, io, presence };
}
