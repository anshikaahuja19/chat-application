// All server settings in one place. Override any of them with environment
// variables (or a .env file, see .env.example).

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  port: toInt(process.env.PORT, 3000),
  // How many messages each room keeps in memory (oldest are dropped first).
  historyLimit: toInt(process.env.HISTORY_LIMIT, 100),
  // Allowed browser origins for CORS. "*" is fine for local development;
  // native apps don't send an Origin header, so this only affects web clients.
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
