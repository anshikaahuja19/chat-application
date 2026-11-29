import { REQUEST_TIMEOUT_MS, SERVER_URL } from '../config';

// Plain HTTP calls to the server (used before a socket connection exists).

// The dummy contacts you can log in as.
export async function fetchUsers() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${SERVER_URL}/api/users`, { signal: controller.signal });
    if (!res.ok) throw new Error(`Server error (${res.status})`);
    const { users } = await res.json();
    return users;
  } catch (err) {
    if (err.message?.startsWith('Server error')) throw err;
    throw new Error(`Can't reach the server at ${SERVER_URL}`);
  } finally {
    clearTimeout(timer);
  }
}
