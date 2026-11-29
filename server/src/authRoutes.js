import { hashPassword, verifyPassword } from './auth.js';
import { createUser, getLoginRecord, getUser } from './repositories/users.js';
import { validateDisplayName, validatePassword, validateUsername } from './validation.js';

// HTTP endpoints for accounts. All bodies and replies are JSON.
//
//   POST /api/auth/signup  { username, name, password } -> 201 { token, user }
//   POST /api/auth/login   { username, password }       -> 200 { token, user }
//   GET  /api/me           (Authorization: Bearer <token>) -> 200 { user }
//
// Errors: { error } with 400 (bad input), 401 (wrong login / bad token),
// 409 (username taken) or 429 (too many wrong passwords).

const AVATAR_COLORS = ['#FFC93C', '#F2A900', '#E07A5F', '#81B29A', '#3D85C6', '#B565A7', '#6B3E1E', '#F4A261'];
const MAX_BODY_BYTES = 4 * 1024;

class HttpError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

const required = (result) => {
  if (!result.ok) throw new HttpError(400, result.error);
  return result.value;
};

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'Request too large');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    return body && typeof body === 'object' ? body : {};
  } catch {
    throw new HttpError(400, 'Body must be JSON');
  }
}

// The visitor's IP. Behind a hosting proxy every request comes from the
// proxy, so use the address it appends to X-Forwarded-For instead. The last
// entry is the one the proxy added; earlier entries can be faked by clients.
const clientIp = (req, trustProxy) => {
  if (trustProxy) {
    const forwarded = String(req.headers['x-forwarded-for'] ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (forwarded.length > 0) return forwarded[forwarded.length - 1];
  }
  return req.socket.remoteAddress;
};

const bearerToken = (req) => {
  const header = req.headers.authorization ?? '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
};

export function createAuthRoutes({ pool, auth, loginLimiter, trustProxy = false }) {
  const signup = async (req) => {
    const body = await readJson(req);
    const username = required(validateUsername(body.username));
    const name = required(validateDisplayName(body.name));
    const password = required(validatePassword(body.password));

    const user = await createUser(pool, {
      username,
      name,
      passwordHash: await hashPassword(password),
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    });
    if (!user) throw new HttpError(409, 'That username is taken');
    return [201, { token: auth.signToken(user.id), user }];
  };

  const login = async (req) => {
    const body = await readJson(req);
    // Same vague message for every failure, so it doesn't reveal which usernames exist.
    const invalid = new HttpError(401, 'Wrong username or password');
    const username = validateUsername(body.username);
    if (!username.ok || typeof body.password !== 'string' || body.password.length === 0) throw invalid;

    const key = `${username.value}|${clientIp(req, trustProxy)}`;
    const wait = loginLimiter.retryAfter(key);
    if (wait > 0) {
      throw new HttpError(429, `Too many attempts. Try again in ${Math.ceil(wait / 60)} min.`, {
        'Retry-After': String(wait),
      });
    }

    const record = await getLoginRecord(pool, username.value);
    // verifyPassword runs even for unknown users so timing gives nothing away
    const ok = (await verifyPassword(body.password, record?.passwordHash)) && record?.passwordHash;
    if (!ok) {
      loginLimiter.fail(key);
      throw invalid;
    }
    loginLimiter.succeed(key);
    return [200, { token: auth.signToken(record.user.id), user: record.user }];
  };

  const me = async (req) => {
    const userId = auth.verifyToken(bearerToken(req));
    const user = userId && (await getUser(pool, userId));
    if (!user) throw new HttpError(401, 'Please log in again');
    return [200, { user }];
  };

  const routes = {
    'POST /api/auth/signup': signup,
    'POST /api/auth/login': login,
    'GET /api/me': me,
  };

  // Returns [status, body, headers] for auth routes, or null if not an auth route.
  return async function handleAuth(req) {
    const route = routes[`${req.method} ${req.url}`];
    if (!route) return null;
    try {
      const [status, body] = await route(req);
      return [status, body, {}];
    } catch (err) {
      if (err instanceof HttpError) return [err.status, { error: err.message }, err.headers];
      throw err;
    }
  };
}
