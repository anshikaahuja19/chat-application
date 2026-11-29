-- Users are the dummy contacts you can log in as.
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          TEXT        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  phone         TEXT        NOT NULL UNIQUE,
  about         TEXT        NOT NULL DEFAULT 'Hey there! I am using i-chat 🌻',
  avatar_color  TEXT        NOT NULL DEFAULT '#FFC93C',
  last_seen_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A one-to-one conversation. The two members are stored in a fixed order
-- (user_a_id < user_b_id) so each pair of people has exactly one row.
CREATE TABLE conversations (
  id          SERIAL PRIMARY KEY,
  user_a_id   INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  user_b_id   INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (user_a_id < user_b_id),
  UNIQUE (user_a_id, user_b_id)
);
CREATE INDEX conversations_user_b_idx ON conversations (user_b_id);

-- delivered_at / read_at drive the ✓ / ✓✓ / blue ✓✓ receipts.
CREATE TABLE messages (
  id               BIGSERIAL PRIMARY KEY,
  conversation_id  INTEGER     NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  sender_id        INTEGER     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  text             TEXT        NOT NULL CHECK (char_length(text) BETWEEN 1 AND 1000),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  delivered_at     TIMESTAMPTZ,
  read_at          TIMESTAMPTZ
);
-- newest-first paging within a conversation
CREATE INDEX messages_conversation_id_idx ON messages (conversation_id, id DESC);
-- fast unread counts / "mark as read"
CREATE INDEX messages_unread_idx ON messages (conversation_id, sender_id) WHERE read_at IS NULL;
