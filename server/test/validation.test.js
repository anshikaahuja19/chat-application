import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ROOMS } from '../src/data/rooms.js';
import {
  MESSAGE_MAX,
  validateMessageText,
  validateRoomId,
  validateUsername,
} from '../src/validation.js';

describe('validateUsername', () => {
  it('accepts and trims a valid name', () => {
    assert.deepEqual(validateUsername('  Daisy '), { ok: true, value: 'Daisy' });
  });

  it('rejects missing, too short and too long names', () => {
    for (const bad of [undefined, null, 42, '', ' a ', 'x'.repeat(21)]) {
      assert.equal(validateUsername(bad).ok, false, `expected ${JSON.stringify(bad)} to fail`);
    }
  });
});

describe('validateMessageText', () => {
  it('accepts and trims text', () => {
    assert.deepEqual(validateMessageText(' hello '), { ok: true, value: 'hello' });
  });

  it('rejects empty, non-string and over-long text', () => {
    for (const bad of [undefined, {}, '', '   ', 'x'.repeat(MESSAGE_MAX + 1)]) {
      assert.equal(validateMessageText(bad).ok, false);
    }
  });
});

describe('validateRoomId', () => {
  it('accepts a known room', () => {
    assert.deepEqual(validateRoomId('general', ROOMS), { ok: true, value: 'general' });
  });

  it('rejects unknown rooms', () => {
    assert.equal(validateRoomId('nope', ROOMS).ok, false);
    assert.equal(validateRoomId(undefined, ROOMS).ok, false);
  });
});
