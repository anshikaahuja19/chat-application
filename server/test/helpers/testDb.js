import { config } from '../../src/config.js';
import { ensureDatabase, migrate } from '../../src/db/migrate.js';
import { createPool } from '../../src/db/pool.js';
import { seed } from '../../src/db/seed.js';

// Fixed secret for tests only (never used by the real server).
export const TEST_JWT_SECRET = 'test-only-secret-'.padEnd(48, 'x');

// Connects to the TEST database (never the dev one), creating and migrating
// it if needed, and fills it with fresh seed data.
export async function setupTestDb() {
  const dbConfig = { ...config.database, database: config.testDatabaseName };
  if (dbConfig.database === config.database.database) {
    throw new Error('Test database must differ from the dev database');
  }
  await ensureDatabase(dbConfig);
  const pool = createPool(dbConfig);
  await migrate(pool);
  await seed(pool);
  return pool;
}

export async function userIdByName(pool, name) {
  const { rows } = await pool.query('SELECT id FROM users WHERE name = $1', [name]);
  return rows[0].id;
}
