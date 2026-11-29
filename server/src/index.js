import { config } from './config.js';
import { createChatServer } from './createServer.js';
import { createPool } from './db/pool.js';

const pool = createPool(config.database);

// Fail fast with a helpful message if the database isn't ready.
try {
  const { rows } = await pool.query(
    `SELECT to_regclass('public.users') IS NOT NULL AS has_users,
            EXISTS (SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'users' AND column_name = 'password_hash') AS has_auth`,
  );
  if (!rows[0].has_users || !rows[0].has_auth) {
    console.error('Database needs updating. Run `npm run db:setup` first.');
    process.exit(1);
  }
} catch (err) {
  const db = config.database;
  console.error(`Can't connect to PostgreSQL at ${db.host}:${db.port}/${db.database}: ${err.message}`);
  console.error('Check server/.env, then run `npm run db:setup`.');
  process.exit(1);
}

let server;
try {
  server = createChatServer({ pool, ...config });
} catch (err) {
  console.error(err.message); // e.g. JWT_SECRET missing
  process.exit(1);
}
const { httpServer, io } = server;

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
