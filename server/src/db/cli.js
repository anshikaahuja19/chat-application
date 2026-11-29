// Database commands:
//   npm run db:setup   create the database (if needed), run migrations,
//                      and add the dummy contacts if the database is empty
//   npm run db:reset   run migrations, then WIPE all chat data and re-seed
import { config } from '../config.js';
import { ensureDatabase, migrate } from './migrate.js';
import { createPool } from './pool.js';
import { seed } from './seed.js';

const command = process.argv[2];
if (!['setup', 'reset'].includes(command)) {
  console.error('Usage: node src/db/cli.js <setup|reset>');
  process.exit(1);
}

const db = config.database;
console.log(`PostgreSQL: ${db.user}@${db.host}:${db.port}/${db.database}`);

try {
  if (await ensureDatabase(db)) console.log(`Created database "${db.database}"`);

  const pool = createPool(db);
  try {
    console.log('Running migrations...');
    const ran = await migrate(pool, { log: console.log });
    if (ran.length === 0) console.log('  already up to date');

    const { rows } = await pool.query('SELECT count(*) AS n FROM users');
    if (command === 'reset' || rows[0].n === 0) {
      const counts = await seed(pool);
      console.log(
        `Seeded ${counts.users} contacts, ${counts.conversations} conversations, ${counts.messages} messages`,
      );
    } else {
      console.log(`Database already has ${rows[0].n} users; skipping seed (use npm run db:reset to re-seed)`);
    }
    console.log('Done 🌻');
  } finally {
    await pool.end();
  }
} catch (err) {
  console.error(`\nDatabase setup failed: ${err.message}`);
  if (err.code === '28P01' || /password/i.test(err.message)) {
    console.error('Check PGUSER / PGPASSWORD in server/.env');
  } else if (err.code === 'ECONNREFUSED') {
    console.error(`Is PostgreSQL running on ${db.host}:${db.port}?`);
  }
  process.exit(1);
}
