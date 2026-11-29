-- Real login: every user gets a unique username and a bcrypt password hash.

ALTER TABLE users ADD COLUMN username TEXT;
ALTER TABLE users ADD COLUMN password_hash TEXT;

-- Existing users get a username from their first name ("Daisy Bloom" -> "daisy").
-- If two people share a first name, later ones get their id appended.
WITH named AS (
  SELECT id,
         lower(regexp_replace(split_part(name, ' ', 1), '[^A-Za-z0-9_]', '', 'g')) AS base,
         row_number() OVER (
           PARTITION BY lower(regexp_replace(split_part(name, ' ', 1), '[^A-Za-z0-9_]', '', 'g'))
           ORDER BY id
         ) AS n
  FROM users
)
UPDATE users u
SET username = CASE
  WHEN length(named.base) >= 3 AND named.n = 1 THEN named.base
  ELSE 'user' || u.id
END
FROM named
WHERE named.id = u.id;

ALTER TABLE users ALTER COLUMN username SET NOT NULL;
-- 3-20 characters: lowercase letters, digits and underscores
ALTER TABLE users ADD CONSTRAINT users_username_format CHECK (username ~ '^[a-z0-9_]{3,20}$');
ALTER TABLE users ADD CONSTRAINT users_username_unique UNIQUE (username);

-- People who sign up don't give a phone number.
ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;

-- Users with no password_hash (created before this migration) can't log in
-- until they are given one, e.g. by `npm run db:reset`.
