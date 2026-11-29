import { config } from './config.js';
import { createChatServer } from './createServer.js';
import { createPool } from './db/pool.js';

const pool = createPool(config.database);

// Fail fast with a helpful message if the database isn't ready.
try {
  const { rows } = await pool.query("SELECT to_regclass('public.users') AS users_table");
  if (!rows[0].users_table) {
    console.error('Database is empty. Run `npm run db:setup` first.');
    process.exit(1);
  }
} catch (err) {
  const db = config.database;
  console.error(`Can't connect to PostgreSQL at ${db.host}:${db.port}/${db.database}: ${err.message}`);
  console.error('Check server/.env, then run `npm run db:setup`.');
  process.exit(1);
}

const { httpServer, io } = createChatServer({ pool, ...config });

httpServer.listen(config.port, () => {
  console.log(`🌻 i-chat server listening on http://localhost:${config.port}`);
});

io.on('connection', (socket) => {
  const { name, id } = socket.data.user;
  console.log(`+ ${name} (#${id}) connected`);
  socket.on('disconnect', (reason) => console.log(`- ${name} (#${id}) disconnected: ${reason}`));
});

// Close connections cleanly on Ctrl+C or when the host stops the process.
const shutdown = (signal) => {
  console.log(`\n${signal} received, shutting down...`);
  setTimeout(() => process.exit(1), 5000).unref(); // force-exit if stuck
  io.close(async () => {
    await pool.end();
    process.exit(0);
  });
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
