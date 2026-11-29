// All server settings in one place. Override any of them with environment
// variables (or a .env file, see .env.example).

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const dbName = process.env.PGDATABASE || 'sunflower_chat';

export const config = {
  port: toInt(process.env.PORT, 3000),
  // Allowed browser origins for CORS. "*" is fine for local development;
  // native apps don't send an Origin header, so this only affects web clients.
  corsOrigin: process.env.CORS_ORIGIN || '*',
  // How many messages to send when a chat is opened / per "load older" page.
  messagePageSize: toInt(process.env.MESSAGE_PAGE_SIZE, 50),
  // Signs login tokens. Must be long and random, and kept secret:
  // anyone who knows it can log in as anyone. Generate one with:
  //   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  jwtSecret: process.env.JWT_SECRET,
  // Set to "true" when running behind a hosting proxy (Render, Railway...)
  // so the wrong-password limit uses the visitor's real IP address.
  trustProxy: process.env.TRUST_PROXY === 'true',

  // PostgreSQL connection. Uses the standard PG* variables so a password with
  // special characters never needs URL-encoding.
  database: {
    host: process.env.PGHOST || 'localhost',
    port: toInt(process.env.PGPORT, 5432),
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || undefined,
    database: dbName,
  },
  // Separate database for `npm test`, so tests never wipe your dev data.
  testDatabaseName: process.env.PGDATABASE_TEST || `${dbName}_test`,
};
