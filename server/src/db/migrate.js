import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

import { withTransaction } from './pool.js';

const MIGRATIONS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

// Creates the database if it doesn't exist yet.
// Hosted databases (Neon, Render...) already exist and often don't allow
// connecting to the built-in "postgres" database, so try the target first
// and only fall back to creating it when Postgres says it doesn't exist.
export async function ensureDatabase(dbConfig) {
  const probe = new pg.Client(dbConfig);
  try {
    await probe.connect();
    return false; // already there
  } catch (err) {
    if (err.code !== '3D000') throw err; // 3D000 = database does not exist
  } finally {
    await probe.end().catch(() => {});
  }

  const admin = new pg.Client({ ...dbConfig, database: 'postgres' });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbConfig.database]);
    if (rowCount === 0) {
      // identifiers can't be parameters; escapeIdentifier quotes it safely
      await admin.query(`CREATE DATABASE ${admin.escapeIdentifier(dbConfig.database)}`);
      return true;
    }
    return false;
  } finally {
    await admin.end();
  }
}

// Applies every .sql file in migrations/ that hasn't run yet, in name order.
// Each file runs in its own transaction and is recorded in schema_migrations.
export async function migrate(pool, { log = () => {} } = {}) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);

  const { rows } = await pool.query('SELECT name FROM schema_migrations');
  const applied = new Set(rows.map((r) => r.name));
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();

  const ran = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    await withTransaction(pool, async (client) => {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
    });
    log(`  applied ${file}`);
    ran.push(file);
  }
  return ran;
}
