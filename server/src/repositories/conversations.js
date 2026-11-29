// All SQL for one-to-one conversations.
import { toMessage } from './messages.js';
import { toUser } from './users.js';

// Conversations store their members in order (user_a_id < user_b_id).
const orderedPair = (x, y) => (x < y ? [x, y] : [y, x]);

// Returns the conversation between two users, creating it on first use.
export async function getOrCreateConversation(db, userId, contactId) {
  const [a, b] = orderedPair(userId, contactId);
  const { rows } = await db.query(
    `INSERT INTO conversations (user_a_id, user_b_id) VALUES ($1, $2)
     ON CONFLICT (user_a_id, user_b_id) DO UPDATE SET user_a_id = EXCLUDED.user_a_id
     RETURNING id`,
    [a, b],
  );
  return rows[0].id;
}

// Returns { id, otherUserId } if `userId` is a member, otherwise null.
// Used to stop people reading or writing other people's chats.
export async function getConversationForMember(db, conversationId, userId) {
  const { rows } = await db.query(
    `SELECT id, CASE WHEN user_a_id = $2 THEN user_b_id ELSE user_a_id END AS other_user_id
     FROM conversations
     WHERE id = $1 AND $2 IN (user_a_id, user_b_id)`,
    [conversationId, userId],
  );
  return rows[0] ? { id: rows[0].id, otherUserId: rows[0].other_user_id } : null;
}

// The chat list: every conversation with at least one message, newest first,
// with the other person, the last message and how many are unread.
export async function listChats(db, userId) {
  const { rows } = await db.query(
    `SELECT c.id AS conversation_id,
            u.*,
            row_to_json(last) AS last_message,
            unread.count AS unread_count
     FROM conversations c
     JOIN users u
       ON u.id = CASE WHEN c.user_a_id = $1 THEN c.user_b_id ELSE c.user_a_id END
     JOIN LATERAL (
       SELECT * FROM messages m
       WHERE m.conversation_id = c.id
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT 1
     ) last ON true
     CROSS JOIN LATERAL (
       SELECT count(*) FROM messages m
       WHERE m.conversation_id = c.id AND m.sender_id <> $1 AND m.read_at IS NULL
     ) unread
     WHERE $1 IN (c.user_a_id, c.user_b_id)
     ORDER BY last.created_at DESC, last.id DESC`,
    [userId],
  );

  return rows.map((row) => {
    // row_to_json gives ISO strings rather than Date objects
    const lm = row.last_message;
    const lastMessage = toMessage({
      ...lm,
      created_at: new Date(lm.created_at),
      delivered_at: lm.delivered_at && new Date(lm.delivered_at),
      read_at: lm.read_at && new Date(lm.read_at),
    });
    return {
      id: row.conversation_id,
      contact: toUser(row),
      lastMessage,
      unreadCount: row.unread_count,
    };
  });
}
