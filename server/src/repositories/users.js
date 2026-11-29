// All SQL for the users table. Rows are converted to camelCase objects
// with timestamps as milliseconds, which is what the app works with.
// password_hash never leaves this file except through getLoginRecord.

const toMillis = (date) => (date ? date.getTime() : null);

export const toUser = (row) => ({
  id: row.id,
  username: row.username,
  name: row.name,
  phone: row.phone,
  about: row.about,
  avatarColor: row.avatar_color,
  lastSeenAt: toMillis(row.last_seen_at),
});

export async function getUser(db, id) {
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] ? toUser(rows[0]) : null;
}

// Everyone except the current user, A–Z.
export async function listContacts(db, userId) {
  const { rows } = await db.query('SELECT * FROM users WHERE id <> $1 ORDER BY name', [userId]);
  return rows.map(toUser);
}

export async function updateLastSeen(db, userId) {
  const { rows } = await db.query(
    'UPDATE users SET last_seen_at = now() WHERE id = $1 RETURNING last_seen_at',
    [userId],
  );
  return toMillis(rows[0]?.last_seen_at);
}

// For login only: the user plus their password hash (null if unknown username).
export async function getLoginRecord(db, username) {
  const { rows } = await db.query('SELECT * FROM users WHERE username = $1', [username]);
  return rows[0] ? { user: toUser(rows[0]), passwordHash: rows[0].password_hash } : null;
}

// Returns the new user, or null if the username is already taken.
export async function createUser(db, { username, name, passwordHash, avatarColor }) {
  const { rows } = await db.query(
    `INSERT INTO users (username, name, password_hash, avatar_color, last_seen_at)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (username) DO NOTHING
     RETURNING *`,
    [username, name, passwordHash, avatarColor],
  );
  return rows[0] ? toUser(rows[0]) : null;
}
