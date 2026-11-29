import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// Password hashing and login tokens.
//
// - Passwords are hashed with bcrypt (a slow, salted hash), so even someone
//   with a copy of the database can't read them.
// - After logging in, the app gets a JWT: a token signed with JWT_SECRET that
//   says "this is user #12" and expires after TOKEN_TTL. The app sends it back
//   to prove who it is; the server checks the signature, no lookup needed.

const BCRYPT_ROUNDS = 10;
const TOKEN_TTL = '30d';

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);

// Always takes about the same time, whether or not the user exists, so the
// response time doesn't reveal which usernames are registered.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash ?? DUMMY_HASH);

export function createAuth({ jwtSecret }) {
  if (!jwtSecret || jwtSecret.length < 32 || jwtSecret.startsWith('replace-with')) {
    throw new Error('JWT_SECRET must be set to at least 32 characters (see server/.env.example)');
  }

  return {
    signToken(userId) {
      return jwt.sign({}, jwtSecret, { subject: String(userId), expiresIn: TOKEN_TTL, algorithm: 'HS256' });
    },

    // Returns the user id, or null if the token is missing, forged or expired.
    verifyToken(token) {
      if (typeof token !== 'string' || token.length === 0) return null;
      try {
        const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
        const id = Number(payload.sub);
        return Number.isSafeInteger(id) && id > 0 ? id : null;
      } catch {
        return null;
      }
    },
  };
}

// Limits wrong-password attempts per username + IP, so passwords can't be
// guessed by trying thousands of them. Kept in memory (resets on restart).
export function createLoginLimiter({ maxAttempts = 10, windowMs = 15 * 60 * 1000 } = {}) {
  const failures = new Map(); // key -> { count, resetAt }

  const entry = (key) => {
    const now = Date.now();
    const e = failures.get(key);
    if (!e || e.resetAt <= now) return null;
    return e;
  };

  return {
    // Seconds until the next try is allowed, or 0 if allowed now.
    retryAfter(key) {
      const e = entry(key);
      return e && e.count >= maxAttempts ? Math.ceil((e.resetAt - Date.now()) / 1000) : 0;
    },
    fail(key) {
      const e = entry(key) ?? { count: 0, resetAt: Date.now() + windowMs };
      e.count += 1;
      failures.set(key, e);
    },
    succeed(key) {
      failures.delete(key);
    },
  };
}
