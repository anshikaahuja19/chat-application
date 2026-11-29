// Never trust what a client sends. Each helper returns
// { ok: true, value } with a cleaned value, or { ok: false, error }.

export const MESSAGE_MAX = 1000;

// Database ids: positive whole numbers. Accepts "12" as well as 12.
export function validateId(input, label = 'id') {
  const n = typeof input === 'string' && /^\d+$/.test(input) ? Number(input) : input;
  if (!Number.isSafeInteger(n) || n <= 0) {
    return { ok: false, error: `Invalid ${label}` };
  }
  return { ok: true, value: n };
}

export function validateMessageText(input) {
  if (typeof input !== 'string') return { ok: false, error: 'Message text is required' };
  const value = input.trim();
  if (value.length === 0) return { ok: false, error: 'Message cannot be empty' };
  if (value.length > MESSAGE_MAX) {
    return { ok: false, error: `Message must be at most ${MESSAGE_MAX} characters` };
  }
  return { ok: true, value };
}

// Usernames: 3-20 lowercase letters, digits or underscores ("Daisy" -> "daisy").
export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function validateUsername(input) {
  if (typeof input !== 'string') return { ok: false, error: 'Username is required' };
  const value = input.trim().toLowerCase();
  if (!USERNAME_PATTERN.test(value)) {
    return { ok: false, error: 'Username must be 3-20 letters, numbers or underscores' };
  }
  return { ok: true, value };
}

export const PASSWORD_MIN = 8;
// bcrypt only looks at the first 72 bytes, so longer passwords are refused
// rather than silently cut short.
const PASSWORD_MAX_BYTES = 72;

export function validatePassword(input) {
  if (typeof input !== 'string' || input.length === 0) return { ok: false, error: 'Password is required' };
  if (input.length < PASSWORD_MIN) {
    return { ok: false, error: `Password must be at least ${PASSWORD_MIN} characters` };
  }
  if (Buffer.byteLength(input, 'utf8') > PASSWORD_MAX_BYTES) {
    return { ok: false, error: 'Password is too long' };
  }
  return { ok: true, value: input }; // never trim passwords
}

export function validateDisplayName(input) {
  if (typeof input !== 'string') return { ok: false, error: 'Name is required' };
  const value = input.trim().replace(/\s+/g, ' ');
  if (value.length < 1 || value.length > 40) return { ok: false, error: 'Name must be 1-40 characters' };
  return { ok: true, value };
}
