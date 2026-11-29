// All SQL for the users table. Rows are converted to camelCase objects
// with timestamps as milliseconds, which is what the app works with.

const toMillis = (date) => (date ? date.getTime() : null);

export const toUser = (row) => ({
  id: row.id,
  name: row.name,
  phone: row.phone,
  about: row.about,
  avatarColor: row.avatar_color,
  lastSeenAt: toMillis(row.last_seen_at),
});

export async function listUsers(db) {
  const { rows } = await db.query('SELECT * FROM users ORDER BY name');
  return rows.map(toUser);
}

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
