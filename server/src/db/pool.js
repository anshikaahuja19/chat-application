import pg from 'pg';

// Return BIGINT/COUNT(*) results (type 20) as JS numbers instead of strings.
// Safe here: ids and counts stay far below Number.MAX_SAFE_INTEGER.
pg.types.setTypeParser(20, (value) => Number.parseInt(value, 10));

// A pool keeps a few connections open and reuses them.
export function createPool(dbConfig) {
  const pool = new pg.Pool({ ...dbConfig, max: 10 });
  // An idle client losing its connection must not crash the server.
  pool.on('error', (err) => console.error('PostgreSQL pool error:', err.message));
  return pool;
}

// Runs `fn(client)` inside a transaction: commits if it resolves,
// rolls back if it throws.
export async function withTransaction(pool, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
