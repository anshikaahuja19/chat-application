import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { MESSAGE_MAX, validateId, validateMessageText } from '../src/validation.js';

describe('validateId', () => {
  it('accepts positive integers and numeric strings', () => {
    assert.deepEqual(validateId(7), { ok: true, value: 7 });
    assert.deepEqual(validateId('42'), { ok: true, value: 42 });
  });

  it('rejects everything else', () => {
    for (const bad of [undefined, null, 0, -1, 1.5, '1.5', 'abc', '', {}, NaN]) {
      assert.equal(validateId(bad).ok, false, `expected ${JSON.stringify(bad)} to fail`);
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
