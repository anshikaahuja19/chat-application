import { createServer as createHttpServer } from 'node:http';
import { Server } from 'socket.io';

import { registerMessageHandlers } from './handlers/messageHandlers.js';
import { registerRoomHandlers } from './handlers/roomHandlers.js';
import { createMessageStore } from './store/messageStore.js';
import { validateUsername } from './validation.js';

// Builds (but does not start) the HTTP + Socket.IO server.
// Kept separate from index.js so tests can start it on a random port.
export function createChatServer({ historyLimit, corsOrigin }) {
  const store = createMessageStore({ historyLimit });

  // Plain Node HTTP server: only a health check, everything else is Socket.IO.
  const httpServer = createHttpServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok' }));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  });

  const io = new Server(httpServer, {
    cors: { origin: corsOrigin },
    maxHttpBufferSize: 16 * 1024, // 16 KB per event is plenty for chat text
  });

  // Every connection must say who it is: io(url, { auth: { username } })
  io.use((socket, next) => {
    const result = validateUsername(socket.handshake.auth?.username);
    if (!result.ok) return next(new Error(result.error));
    socket.data.username = result.value;
    next();
  });

  io.on('connection', (socket) => {
    registerRoomHandlers(io, socket, { store });
    registerMessageHandlers(io, socket, { store });
  });

  return { httpServer, io, store };
}
