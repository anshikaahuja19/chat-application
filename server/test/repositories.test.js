import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { verifyPassword } from '../src/auth.js';
import { DEMO_PASSWORD, SEED_USERS } from '../src/db/seed.js';
import { getConversationForMember, getOrCreateConversation, listChats } from '../src/repositories/conversations.js';
import {
  insertMessage,
  listMessages,
  markConversationRead,
  markDeliveredTo,
} from '../src/repositories/messages.js';
import { createUser, getLoginRecord, listContacts } from '../src/repositories/users.js';
import { setupTestDb, userIdByName } from './helpers/testDb.js';

describe('repositories (PostgreSQL)', () => {
  let pool;
  let daisy;
  let rowan;
  let leo;

  before(async () => {
    pool = await setupTestDb();
    daisy = await userIdByName(pool, 'Daisy Bloom');
    rowan = await userIdByName(pool, 'Rowan Hart');
    leo = await userIdByName(pool, 'Leo Park');
  });

  after(() => pool.end());

  it('stores usernames and bcrypt hashes, never plain passwords', async () => {
    const record = await getLoginRecord(pool, 'daisy');
    assert.equal(record.user.name, 'Daisy Bloom');
    assert.equal(record.user.passwordHash, undefined, 'hash must not leak into user objects');
    assert.match(record.passwordHash, /^\$2b\$10\$/);
    assert.equal(await verifyPassword(DEMO_PASSWORD, record.passwordHash), true);
    assert.equal(await verifyPassword('wrong-password', record.passwordHash), false);
    assert.equal(await getLoginRecord(pool, 'nobody'), null);
  });

  it('creates users with unique usernames', async () => {
    const user = await createUser(pool, { username: 'newbie', name: 'New Bie', passwordHash: 'h', avatarColor: '#FFC93C' });
    assert.equal(user.username, 'newbie');
    const dupe = await createUser(pool, { username: 'newbie', name: 'Other', passwordHash: 'h', avatarColor: '#FFC93C' });
    assert.equal(dupe, null);
  });

  it('lists contacts A-Z without yourself', async () => {
    const contacts = await listContacts(pool, daisy);
    assert.equal(contacts.length, SEED_USERS.length); // 7 seeded others + "newbie"
    assert.equal(contacts[0].name, 'Kai Moreno');
    assert.ok(!contacts.some((c) => c.id === daisy));
  });

  it('lists chats newest first with unread counts', async () => {
    const chats = await listChats(pool, daisy);
    // Rowan's message (11 min ago) is the newest of Daisy's chats
    assert.equal(chats[0].contact.name, 'Rowan Hart');
    assert.equal(chats[0].unreadCount, 2);
    assert.equal(chats[0].lastMessage.text, 'Giant ones, apparently 3 metres tall 😄');

    const times = chats.map((c) => c.lastMessage.createdAt);
    assert.deepEqual(times, [...times].sort((a, b) => b - a));
  });

  it('creates exactly one conversation per pair, in either direction', async () => {
    const first = await getOrCreateConversation(pool, daisy, leo);
    const second = await getOrCreateConversation(pool, leo, daisy);
    assert.equal(first, second);

    // empty conversations don't appear in the chat list
    const chats = await listChats(pool, daisy);
    assert.ok(!chats.some((c) => c.id === first));
  });

  it('only lets members access a conversation', async () => {
    const conversationId = await getOrCreateConversation(pool, daisy, rowan);
    assert.deepEqual(await getConversationForMember(pool, conversationId, daisy), {
      id: conversationId,
      otherUserId: rowan,
    });
    assert.equal(await getConversationForMember(pool, conversationId, leo), null);
  });

  it('marks messages read and delivered', async () => {
    const conversationId = await getOrCreateConversation(pool, daisy, rowan);
    const read = await markConversationRead(pool, conversationId, daisy);
    assert.equal(read.length, 2);
    assert.ok(read.every((m) => m.senderId === rowan && m.readAt && m.deliveredAt));

    const chats = await listChats(pool, daisy);
    assert.equal(chats.find((c) => c.id === conversationId).unreadCount, 0);

    // a message sent while Leo is offline is delivered when he connects
    const leoChat = await getOrCreateConversation(pool, daisy, leo);
    const msg = await insertMessage(pool, { conversationId: leoChat, senderId: daisy, text: 'hi', delivered: false });
    assert.equal(msg.deliveredAt, null);
    const delivered = await markDeliveredTo(pool, leo);
    assert.ok(delivered.some((m) => m.id === msg.id && m.deliveredAt));
  });

  it('pages through history, oldest first', async () => {
    const conversationId = await getOrCreateConversation(pool, rowan, leo);
    for (let i = 1; i <= 5; i++) {
      await insertMessage(pool, { conversationId, senderId: rowan, text: `p${i}`, delivered: true });
    }
    const page1 = await listMessages(pool, conversationId, { limit: 3 });
    assert.deepEqual(page1.messages.map((m) => m.text), ['p3', 'p4', 'p5']);
    assert.equal(page1.hasMore, true);

    const page2 = await listMessages(pool, conversationId, { limit: 3, beforeId: page1.messages[0].id });
    assert.deepEqual(page2.messages.map((m) => m.text).slice(-2), ['p1', 'p2']);
  });
});
