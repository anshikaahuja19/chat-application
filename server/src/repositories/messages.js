// All SQL for the messages table.

const toMillis = (date) => (date ? date.getTime() : null);

export const toMessage = (row) => ({
  id: row.id,
  conversationId: row.conversation_id,
  senderId: row.sender_id,
  text: row.text,
  createdAt: toMillis(row.created_at),
  deliveredAt: toMillis(row.delivered_at),
  readAt: toMillis(row.read_at),
});

// `delivered` = the recipient is online right now, so it is delivered instantly.
export async function insertMessage(db, { conversationId, senderId, text, delivered }) {
  const { rows } = await db.query(
    `INSERT INTO messages (conversation_id, sender_id, text, delivered_at)
     VALUES ($1, $2, $3, CASE WHEN $4 THEN now() END)
     RETURNING *`,
    [conversationId, senderId, text, delivered],
  );
  return toMessage(rows[0]);
}

// One page of messages, oldest first. Pass `beforeId` to load older pages.
export async function listMessages(db, conversationId, { beforeId = null, limit = 50 } = {}) {
  const { rows } = await db.query(
    `SELECT * FROM messages
     WHERE conversation_id = $1 AND ($2::bigint IS NULL OR id < $2)
     ORDER BY id DESC
     LIMIT $3`,
    [conversationId, beforeId, limit + 1], // one extra row tells us if there are more
  );
  const hasMore = rows.length > limit;
  return { messages: rows.slice(0, limit).reverse().map(toMessage), hasMore };
}

// Marks every message the reader received in this conversation as read.
// Returns the updated messages so their senders can be told (blue ticks).
export async function markConversationRead(db, conversationId, readerId) {
  const { rows } = await db.query(
    `UPDATE messages
     SET read_at = now(), delivered_at = COALESCE(delivered_at, now())
     WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL
     RETURNING *`,
    [conversationId, readerId],
  );
  return rows.map(toMessage);
}

// When a user comes online, everything waiting for them becomes "delivered".
export async function markDeliveredTo(db, userId) {
  const { rows } = await db.query(
    `UPDATE messages m
     SET delivered_at = now()
     FROM conversations c
     WHERE m.conversation_id = c.id
       AND $1 IN (c.user_a_id, c.user_b_id)
       AND m.sender_id <> $1
       AND m.delivered_at IS NULL
     RETURNING m.*`,
    [userId],
  );
  return rows.map(toMessage);
}
