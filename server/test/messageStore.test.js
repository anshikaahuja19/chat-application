import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createMessageStore } from '../src/store/messageStore.js';

describe('messageStore', () => {
  it('adds messages with id and timestamp', () => {
    const store = createMessageStore({ historyLimit: 10 });
    const msg = store.add({ roomId: 'general', user: 'Daisy', text: 'hi' });

    assert.equal(typeof msg.id, 'string');
    assert.equal(typeof msg.createdAt, 'number');
    assert.deepEqual(store.history('general'), [msg]);
    assert.equal(store.last('general'), msg);
  });

  it('keeps rooms separate', () => {
    const store = createMessageStore({ historyLimit: 10 });
    store.add({ roomId: 'general', user: 'Daisy', text: 'a' });

    assert.equal(store.history('random').length, 0);
    assert.equal(store.last('random'), null);
  });

  it('drops the oldest messages past the history limit', () => {
    const store = createMessageStore({ historyLimit: 3 });
    for (let i = 1; i <= 5; i++) store.add({ roomId: 'general', user: 'Daisy', text: `m${i}` });

    assert.deepEqual(
      store.history('general').map((m) => m.text),
      ['m3', 'm4', 'm5'],
    );
  });

  it('returns a copy so callers cannot change stored history', () => {
    const store = createMessageStore({ historyLimit: 10 });
    store.add({ roomId: 'general', user: 'Daisy', text: 'a' });
    store.history('general').push('junk');

    assert.equal(store.history('general').length, 1);
  });
});
