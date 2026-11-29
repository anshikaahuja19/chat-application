// An error whose message is safe to show to the user (bad input, not allowed...).
// Any other error is logged and replaced with a generic message.
export class ClientError extends Error {}

// Throws a ClientError when a validation result failed, otherwise returns the value.
export function required(result) {
  if (!result.ok) throw new ClientError(result.error);
  return result.value;
}

// Wraps an async event handler so that:
//  - the payload is always an object (clients may send null, a string, etc.)
//  - the acknowledgement callback is optional
//  - the result is sent back as the acknowledgement
//  - errors become { ok: false, error } instead of crashing the server
export const handler = (fn) => async (payload, ack) => {
  const reply = typeof payload === 'function' ? payload : typeof ack === 'function' ? ack : () => {};
  const data = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
  try {
    reply({ ok: true, ...(await fn(data)) });
  } catch (err) {
    if (err instanceof ClientError) {
      reply({ ok: false, error: err.message });
    } else {
      console.error('Handler error:', err);
      reply({ ok: false, error: 'Something went wrong on the server' });
    }
  }
};

// Every socket joins a room named after its user, so we can reach all of a
// user's devices at once with io.to(userRoom(id)).
export const userRoom = (userId) => `user:${userId}`;
