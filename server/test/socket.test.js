import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, describe, it } from 'node:test';
import { io as connect } from 'socket.io-client';

import { createChatServer } from '../src/createServer.js';
import { setupTestDb, userIdByName } from './helpers/testDb.js';

// Resolves with the first `event` payload that matches `predicate`.
const waitFor = (socket, event, predicate = () => true, timeoutMs = 2000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${event}`)), timeoutMs);
    const listener = (data) => {
      if (!predicate(data)) return;
      clearTimeout(timer);
      socket.off(event, listener);
      resolve(data);
    };
    socket.on(event, listener);
  });

// End-to-end tests: real server + real PostgreSQL (test database) + real
// Socket.IO clients, the same way the app talks to it.
describe('chat server (socket.io + PostgreSQL)', () => {
  let pool;
  let server;
  let url;
  const ids = {};
  const clients = [];

  before(async () => {
    pool = await setupTestDb();
    for (const name of ['Daisy Bloom', 'Rowan Hart', 'Kai Moreno', 'Leo Park', 'Zoe Williams']) {
      ids[name.split(' ')[0].toLowerCase()] = await userIdByName(pool, name);
    }
    server = createChatServer({ pool, messagePageSize: 50 });
    server.httpServer.listen(0);
    await once(server.httpServer, 'listening');
    url = `http://localhost:${server.httpServer.address().port}`;
  });

  after(async () => {
    clients.forEach((c) => c.disconnect());
    await new Promise((resolve) => server.io.close(resolve));
    await pool.end();
  });

  const client = async (userId) => {
    const socket = connect(url, { auth: { userId }, transports: ['websocket'], forceNew: true });
    clients.push(socket);
    await once(socket, 'connect');
    return socket;
  };

  it('serves health and the user list over HTTP', async () => {
    const health = await fetch(`${url}/health`);
    assert.deepEqual(await health.json(), { status: 'ok' });

    const res = await fetch(`${url}/api/users`);
    const { users } = await res.json();
    assert.equal(users.length, 8);
    assert.ok(users.every((u) => u.id && u.name && u.avatarColor));
  });

  it('rejects connections without a valid user', async () => {
    for (const auth of [{}, { userId: 'abc' }, { userId: 99999 }]) {
      const socket = connect(url, { auth, transports: ['websocket'], forceNew: true });
      clients.push(socket);
      const [err] = await once(socket, 'connect_error');
      assert.ok(err.message);
    }
  });

  it('lists contacts and chats', async () => {
    const daisy = await client(ids.daisy);
    const { contacts } = await daisy.emitWithAck('contacts:list');
    assert.equal(contacts.length, 7);

    const { chats } = await daisy.emitWithAck('chats:list');
    assert.equal(chats[0].contact.name, 'Rowan Hart');
    assert.equal(chats[0].unreadCount, 2);
    daisy.disconnect();
  });

  it('opening a chat returns history, marks it read and turns the ticks blue', async () => {
    const rowan = await client(ids.rowan);
    const daisy = await client(ids.daisy);

    const blueTicks = waitFor(rowan, 'message:status', (s) => s.readAt);
    const opened = await daisy.emitWithAck('chat:open', { contactId: ids.rowan });
    assert.equal(opened.ok, true);
    assert.equal(opened.chat.contact.name, 'Rowan Hart');
    assert.equal(opened.chat.contact.online, true);
    assert.equal(opened.messages.at(-1).text, 'Giant ones, apparently 3 metres tall 😄');

    const status = await blueTicks;
    assert.equal(status.conversationId, opened.chat.id);
    assert.equal(status.messageIds.length, 2);

    const { chats } = await daisy.emitWithAck('chats:list');
    assert.equal(chats.find((c) => c.id === opened.chat.id).unreadCount, 0);
    rowan.disconnect();
    daisy.disconnect();
  });

  it('delivers messages live to both people, delivered when online', async () => {
    const daisy = await client(ids.daisy);
    const kai = await client(ids.kai);
    const { chat } = await daisy.emitWithAck('chat:open', { contactId: ids.kai });

    const onKai = waitFor(kai, 'message:new');
    const onDaisy = waitFor(daisy, 'message:new');
    const sent = await daisy.emitWithAck('message:send', { conversationId: chat.id, text: '  hello 🌻 ' });
    assert.equal(sent.ok, true);
    assert.equal(sent.message.text, 'hello 🌻');
    assert.ok(sent.message.deliveredAt, 'Kai is online so it is delivered');

    assert.equal((await onKai).id, sent.message.id);
    assert.equal((await onDaisy).id, sent.message.id);

    // Kai reads it -> Daisy gets blue ticks
    const read = waitFor(daisy, 'message:status', (s) => s.messageIds.includes(sent.message.id));
    const res = await kai.emitWithAck('messages:read', { conversationId: chat.id });
    assert.equal(res.count, 1);
    assert.ok((await read).readAt);
    daisy.disconnect();
    kai.disconnect();
  });

  it('marks offline messages delivered when the recipient connects', async () => {
    const daisy = await client(ids.daisy);
    const { chat } = await daisy.emitWithAck('chat:open', { contactId: ids.zoe });
    const sent = await daisy.emitWithAck('message:send', { conversationId: chat.id, text: 'you there?' });
    assert.equal(sent.message.deliveredAt, null, 'Zoe is offline: single tick');

    const delivered = waitFor(daisy, 'message:status', (s) => s.messageIds.includes(sent.message.id));
    await client(ids.zoe);
    const status = await delivered;
    assert.ok(status.deliveredAt);
    assert.equal(status.readAt, undefined);
  });

  it('forwards typing and announces online / last seen', async () => {
    const leo = await client(ids.leo);
    const rowan = await client(ids.rowan);
    const { chat } = await leo.emitWithAck('chat:open', { contactId: ids.rowan });

    const typing = waitFor(rowan, 'typing');
    leo.emit('typing', { conversationId: chat.id, isTyping: true });
    assert.deepEqual(await typing, { conversationId: chat.id, userId: ids.leo, isTyping: true });

    const offline = waitFor(rowan, 'presence', (p) => p.userId === ids.leo && !p.online);
    leo.disconnect();
    const p = await offline;
    assert.ok(p.lastSeenAt > Date.now() - 5000);

    const online = waitFor(rowan, 'presence', (e) => e.userId === ids.leo && e.online);
    await client(ids.leo);
    await online;
  });

  it("blocks access to other people's conversations and bad input", async () => {
    const leo = await client(ids.leo);
    const daisy = await client(ids.daisy);
    const { chat } = await daisy.emitWithAck('chat:open', { contactId: ids.kai }); // Daisy <-> Kai

    const steal = await leo.emitWithAck('message:send', { conversationId: chat.id, text: 'hi' });
    assert.deepEqual(steal, { ok: false, error: 'Conversation not found' });
    assert.equal((await leo.emitWithAck('messages:history', { conversationId: chat.id })).ok, false);

    assert.equal((await daisy.emitWithAck('chat:open', { contactId: ids.daisy })).ok, false);
    assert.equal((await daisy.emitWithAck('chat:open', null)).ok, false);
    assert.equal((await daisy.emitWithAck('message:send', { conversationId: chat.id, text: '  ' })).ok, false);
  });
});
