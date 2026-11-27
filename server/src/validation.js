// Never trust what a client sends. Each helper returns
// { ok: true, value } with a cleaned value, or { ok: false, error }.

export const USERNAME_MIN = 2;
export const USERNAME_MAX = 20;
export const MESSAGE_MAX = 1000;

export function validateUsername(input) {
  if (typeof input !== 'string') return { ok: false, error: 'Username is required' };
  const value = input.trim();
  if (value.length < USERNAME_MIN || value.length > USERNAME_MAX) {
    return { ok: false, error: `Username must be ${USERNAME_MIN}-${USERNAME_MAX} characters` };
  }
  return { ok: true, value };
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

export function validateRoomId(input, rooms) {
  if (typeof input !== 'string' || !rooms.some((room) => room.id === input)) {
    return { ok: false, error: 'Unknown room' };
  }
  return { ok: true, value: input };
}
