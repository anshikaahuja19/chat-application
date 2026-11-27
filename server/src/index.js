import { config } from './config.js';
import { createChatServer } from './createServer.js';

const { httpServer, io } = createChatServer(config);

httpServer.listen(config.port, () => {
  console.log(`🌻 Sunflower Chat server listening on http://localhost:${config.port}`);
});

io.on('connection', (socket) => {
  console.log(`+ ${socket.data.username} connected (${socket.id})`);
  socket.on('disconnect', (reason) => {
    console.log(`- ${socket.data.username} disconnected: ${reason}`);
  });
});

// Close connections cleanly on Ctrl+C or when the host stops the process.
const shutdown = (signal) => {
  console.log(`\n${signal} received, shutting down...`);
  io.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref(); // force-exit if stuck
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
