import { REQUEST_TIMEOUT_MS } from '../config';

// Sends an event and waits for the server's acknowledgement.
// The server always answers { ok: true, ... } or { ok: false, error }.
// Resolves with the answer on success; throws an Error otherwise
// (server error, not connected, or no answer within the timeout).
export async function socketRequest(socket, event, ...args) {
  if (!socket?.connected) {
    throw new Error('Not connected to the chat server');
  }

  let response;
  try {
    response = await socket.timeout(REQUEST_TIMEOUT_MS).emitWithAck(event, ...args);
  } catch {
    throw new Error('The server did not respond. Please try again.');
  }

  if (!response?.ok) {
    throw new Error(response?.error ?? 'Something went wrong');
  }
  return response;
}
