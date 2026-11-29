import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  MESSAGE_MAX,
  validateDisplayName,
  validateId,
  validateMessageText,
  validatePassword,
  validateUsername,
} from '../src/validation.js';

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

describe('validateUsername', () => {
  it('lowercases and trims', () => {
    assert.deepEqual(validateUsername('  Daisy_1 '), { ok: true, value: 'daisy_1' });
  });
  it('rejects bad usernames', () => {
    for (const bad of [undefined, 'ab', 'x'.repeat(21), 'has space', 'émoji', 'dash-name']) {
      assert.equal(validateUsername(bad).ok, false, `expected ${JSON.stringify(bad)} to fail`);
    }
  });
});

describe('validatePassword', () => {
  it('accepts 8+ characters without trimming', () => {
    assert.deepEqual(validatePassword(' secret12 '), { ok: true, value: ' secret12 ' });
  });
  it('rejects short, missing and over-long passwords', () => {
    for (const bad of [undefined, '', 'short', 'x'.repeat(73), '🌻'.repeat(19)]) {
      assert.equal(validatePassword(bad).ok, false);
    }
  });
});

describe('validateDisplayName', () => {
  it('collapses spaces', () => {
    assert.deepEqual(validateDisplayName('  Daisy   Bloom '), { ok: true, value: 'Daisy Bloom' });
  });
  it('rejects empty and long names', () => {
    for (const bad of [undefined, '   ', 'x'.repeat(41)]) assert.equal(validateDisplayName(bad).ok, false);
  });
});
