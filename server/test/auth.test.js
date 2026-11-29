import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, describe, it } from 'node:test';
import { io as connect } from 'socket.io-client';

import { createLoginLimiter } from '../src/auth.js';
import { createChatServer } from '../src/createServer.js';
import { DEMO_PASSWORD } from '../src/db/seed.js';
import { setupTestDb, TEST_JWT_SECRET } from './helpers/testDb.js';

// Sign-up, login and token checks over real HTTP + Socket.IO.
describe('accounts (signup, login, tokens)', () => {
  let pool;
  let server;
  let url;
  const sockets = [];

  before(async () => {
    pool = await setupTestDb();
    server = createChatServer({
      pool,
      jwtSecret: TEST_JWT_SECRET,
      loginLimiter: createLoginLimiter({ maxAttempts: 3, windowMs: 60_000 }),
    });
    server.httpServer.listen(0);
    await once(server.httpServer, 'listening');
    url = `http://localhost:${server.httpServer.address().port}`;
  });

  after(async () => {
    sockets.forEach((s) => s.disconnect());
    await new Promise((resolve) => server.io.close(resolve));
    await pool.end();
  });

  const post = async (path, body) => {
    const res = await fetch(`${url}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };

  const me = async (token) => {
    const res = await fetch(`${url}/api/me`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    return { status: res.status, body: await res.json() };
  };

  it('logs in a seeded user with the demo password', async () => {
    const { status, body } = await post('/api/auth/login', { username: 'Daisy', password: DEMO_PASSWORD });
    assert.equal(status, 200);
    assert.equal(body.user.username, 'daisy');
    assert.equal(body.user.passwordHash, undefined);
    assert.equal(typeof body.token, 'string');

    const who = await me(body.token);
    assert.equal(who.status, 200);
    assert.equal(who.body.user.name, 'Daisy Bloom');
  });

  it('gives the same error for a wrong password and an unknown user', async () => {
    const wrong = await post('/api/auth/login', { username: 'rowan', password: 'not-the-password' });
    const ghost = await post('/api/auth/login', { username: 'ghost', password: 'whatever123' });
    assert.equal(wrong.status, 401);
    assert.deepEqual(wrong.body, ghost.body);
  });

  it('locks a username after too many wrong passwords', async () => {
    for (let i = 0; i < 3; i++) {
      assert.equal((await post('/api/auth/login', { username: 'kai', password: 'guess-' + i })).status, 401);
    }
    const locked = await post('/api/auth/login', { username: 'kai', password: DEMO_PASSWORD });
    assert.equal(locked.status, 429, 'even the right password is refused while locked');
    // other users are unaffected
    assert.equal((await post('/api/auth/login', { username: 'leo', password: DEMO_PASSWORD })).status, 200);
  });

  it('signs up a new user who can then chat', async () => {
    const res = await post('/api/auth/signup', { username: 'Sunny_Day', name: '  Sunny  Day ', password: 'petals-and-seeds' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.username, 'sunny_day');
    assert.equal(res.body.user.name, 'Sunny Day');

    const again = await post('/api/auth/login', { username: 'sunny_day', password: 'petals-and-seeds' });
    assert.equal(again.status, 200);

    // the token works for Socket.IO, and the new user appears for others
    const socket = connect(url, { auth: { token: res.body.token }, transports: ['websocket'], forceNew: true });
    sockets.push(socket);
    await once(socket, 'connect');
    const { contacts } = await socket.emitWithAck('contacts:list');
    assert.equal(contacts.length, 8);
  });

  it('rejects taken usernames and invalid sign-ups', async () => {
    assert.equal((await post('/api/auth/signup', { username: 'daisy', name: 'Fake', password: 'password123' })).status, 409);
    for (const body of [
      { username: 'ab', name: 'A', password: 'password123' },
      { username: 'valid_name', name: '', password: 'password123' },
      { username: 'valid_name', name: 'Val', password: 'short' },
      '{not json',
    ]) {
      assert.equal((await post('/api/auth/signup', body)).status, 400, JSON.stringify(body));
    }
  });

  it('behind a proxy, locks out per real visitor IP (X-Forwarded-For)', async () => {
    const proxied = createChatServer({
      pool,
      jwtSecret: TEST_JWT_SECRET,
      trustProxy: true,
      loginLimiter: createLoginLimiter({ maxAttempts: 2, windowMs: 60_000 }),
    });
    proxied.httpServer.listen(0);
    await once(proxied.httpServer, 'listening');
    const base = `http://localhost:${proxied.httpServer.address().port}`;
    const loginFrom = (ip, password) =>
      fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `9.9.9.9, ${ip}` },
        body: JSON.stringify({ username: 'mia', password }),
      }).then((r) => r.status);

    try {
      assert.equal(await loginFrom('1.1.1.1', 'bad-guess-1'), 401);
      assert.equal(await loginFrom('1.1.1.1', 'bad-guess-2'), 401);
      assert.equal(await loginFrom('1.1.1.1', DEMO_PASSWORD), 429, 'attacker IP is locked');
      assert.equal(await loginFrom('2.2.2.2', DEMO_PASSWORD), 200, 'the real owner can still log in');
    } finally {
      await new Promise((resolve) => proxied.io.close(resolve));
    }
  });

  it('rejects missing and bad tokens on /api/me', async () => {
    assert.equal((await me()).status, 401);
    assert.equal((await me('not.a.token')).status, 401);
  });
});
