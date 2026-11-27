import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, describe, it } from 'node:test';
import { io as connect } from 'socket.io-client';

import { createChatServer } from '../src/createServer.js';

// End-to-end tests: start the real server on a random port and talk to it
// with real Socket.IO clients, the same way the app will.
describe('chat server (socket.io)', () => {
  let server;
  let url;
  const clients = [];

  before(async () => {
    server = createChatServer({ historyLimit: 50, corsOrigin: '*' });
    server.httpServer.listen(0);
    await once(server.httpServer, 'listening');
    url = `http://localhost:${server.httpServer.address().port}`;
  });

  after(() => {
    clients.forEach((c) => c.disconnect());
    server.io.close();
  });

  const client = async (username) => {
    const socket = connect(url, { auth: { username }, transports: ['websocket'], forceNew: true });
    clients.push(socket);
    await once(socket, 'connect');
    return socket;
  };

  it('responds to the health check', async () => {
    const res = await fetch(`${url}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
  });

  it('rejects a connection without a valid username', async () => {
    const socket = connect(url, { auth: { username: 'x' }, transports: ['websocket'], forceNew: true });
    clients.push(socket);
    const [err] = await once(socket, 'connect_error');
    assert.match(err.message, /Username/);
  });

  it('lists rooms', async () => {
    const daisy = await client('Daisy');
    const res = await daisy.emitWithAck('rooms:list');
    assert.equal(res.ok, true);
    assert.deepEqual(
      res.rooms.map((r) => r.id),
      ['general', 'random', 'garden'],
    );
  });

  it('broadcasts messages to everyone in the room and keeps history', async () => {
    const daisy = await client('Daisy');
    const rowan = await client('Rowan');

    await daisy.emitWithAck('room:join', { roomId: 'garden' });
    const join = await rowan.emitWithAck('room:join', { roomId: 'garden' });
    assert.deepEqual(join.users, ['Daisy', 'Rowan']);

    const received = once(rowan, 'message:new');
    const sent = await daisy.emitWithAck('message:send', { roomId: 'garden', text: '  hello 🌻 ' });
    assert.equal(sent.ok, true);

    const [message] = await received;
    assert.equal(message.text, 'hello 🌻');
    assert.equal(message.user, 'Daisy');
    assert.equal(message.id, sent.message.id);

    // a late joiner gets the history
    const kai = await client('Kai');
    const late = await kai.emitWithAck('room:join', { roomId: 'garden' });
    assert.equal(late.history.at(-1).id, message.id);
  });

  it('does not deliver messages to other rooms', async () => {
    const a = await client('Alice');
    const b = await client('Bob');
    await a.emitWithAck('room:join', { roomId: 'general' });
    await b.emitWithAck('room:join', { roomId: 'random' });

    let leaked = false;
    b.on('message:new', () => (leaked = true));
    await a.emitWithAck('message:send', { roomId: 'general', text: 'only general' });
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(leaked, false);
  });

  it('rejects bad input with an error instead of crashing', async () => {
    const daisy = await client('Daisy');

    assert.equal((await daisy.emitWithAck('room:join', { roomId: 'nope' })).ok, false);
    assert.equal((await daisy.emitWithAck('room:join', null)).ok, false);

    const notJoined = await daisy.emitWithAck('message:send', { roomId: 'random', text: 'hi' });
    assert.equal(notJoined.ok, false);

    await daisy.emitWithAck('room:join', { roomId: 'random' });
    const empty = await daisy.emitWithAck('message:send', { roomId: 'random', text: '   ' });
    assert.equal(empty.ok, false);
  });

  it('updates the user list when someone leaves or disconnects', async () => {
    const x = await client('Xena');
    const y = await client('Yuri');
    await x.emitWithAck('room:join', { roomId: 'general' });
    await y.emitWithAck('room:join', { roomId: 'general' });

    // wait for the update that no longer contains Yuri (an earlier
    // "Yuri joined" update may still be in flight)
    const update = new Promise((resolve) => {
      x.on('room:users', (data) => {
        if (data.roomId === 'general' && !data.users.includes('Yuri')) resolve(data.users);
      });
    });
    y.disconnect();
    const users = await update;
    assert.equal(users.includes('Xena'), true);
  });
});
