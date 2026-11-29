import { createServer as createHttpServer } from 'node:http';
import { Server } from 'socket.io';

import { createAuth, createLoginLimiter } from './auth.js';
import { createAuthRoutes } from './authRoutes.js';
import { registerChatHandlers } from './handlers/chatHandlers.js';
import { registerContactHandlers } from './handlers/contactHandlers.js';
import { registerMessageHandlers } from './handlers/messageHandlers.js';
import { handlePresence } from './handlers/presenceHandlers.js';
import { createPresence } from './presence.js';
import { getUser } from './repositories/users.js';

const sendJson = (res, status, body, headers = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
};

// Builds (but does not start) the HTTP + Socket.IO server.
// Kept separate from index.js so tests can start it on a random port.
export function createChatServer({
  pool,
  jwtSecret,
  corsOrigin = '*',
  messagePageSize = 50,
  loginLimiter,
  trustProxy = false,
}) {
  const auth = createAuth({ jwtSecret });
  const presence = createPresence();
  const handleAuth = createAuthRoutes({
    pool,
    auth,
    trustProxy,
    loginLimiter: loginLimiter ?? createLoginLimiter(),
  });

  // Plain HTTP for things needed before connecting:
  //   GET  /health            -> { status: 'ok' } (also checks the database)
  //   POST /api/auth/signup, POST /api/auth/login, GET /api/me  (see authRoutes.js)
  const httpServer = createHttpServer(async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/health') {
        await pool.query('SELECT 1');
        return sendJson(res, 200, { status: 'ok' });
      }
      const result = await handleAuth(req);
      if (result) return sendJson(res, ...result);
      return sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      console.error('HTTP error:', err.message);
      return sendJson(res, 503, { error: 'Server unavailable' });
    }
  });

  const io = new Server(httpServer, {
    cors: { origin: corsOrigin },
    maxHttpBufferSize: 16 * 1024, // 16 KB per event is plenty for chat text
  });

  // Every connection must carry a valid login token: io(url, { auth: { token } })
  io.use(async (socket, next) => {
    const userId = auth.verifyToken(socket.handshake.auth?.token);
    if (!userId) return next(new Error('Please log in again'));
    try {
      const user = await getUser(pool, userId);
      if (!user) return next(new Error('Please log in again'));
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

  return { httpServer, io, presence, auth };
}
