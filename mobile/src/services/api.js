import { REQUEST_TIMEOUT_MS, SERVER_URL } from '../config';

// Plain HTTP calls to the server's account endpoints.
// Errors are thrown as Error(message) with a message you can show the user;
// err.status holds the HTTP status (401 = not logged in / wrong password).

async function request(path, { method = 'GET', body, token } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(`${SERVER_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error(`Can't reach the server at ${SERVER_URL}`), { status: 0 });
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(data.error ?? `Server error (${res.status})`), { status: res.status });
  }
  return data;
}

// -> { token, user }
export const login = (username, password) =>
  request('/api/auth/login', { method: 'POST', body: { username, password } });

// -> { token, user }
export const signup = ({ username, name, password }) =>
  request('/api/auth/signup', { method: 'POST', body: { username, name, password } });

// -> { user } for the owner of `token`
export const fetchMe = (token) => request('/api/me', { token });
