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
