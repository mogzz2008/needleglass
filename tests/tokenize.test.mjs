import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { countTokens, tokenPieces, compareEncodings, chatTokenCount, decodeIds, encodeIds } from '../public/js/core/tokenize.js';
import { NEEDLE_EN, NEEDLE_JA } from '../public/js/core/corpus.js';

describe('o200k and cl100k tokenization', () => {
  it('matches the public tiktoken example for o200k_base', () => {
    assert.equal(countTokens('tiktoken is great!', 'o200k_base'), 6);
    const pieces = tokenPieces('tiktoken is great!', 'o200k_base');
    assert.equal(pieces.length, 6);
    assert.equal(pieces.map((p) => p.text).join(''), 'tiktoken is great!');
  });

  it('round-trips needle text through encode and decode', () => {
    const ids = encodeIds(NEEDLE_EN, 'o200k_base');
    assert.equal(decodeIds(ids, 'o200k_base'), NEEDLE_EN);
    assert.ok(ids.length > 10);
    assert.ok(ids.length < 80);
  });

  it('uses more tokens for the Japanese warranty than the English one', () => {
    const en = countTokens(NEEDLE_EN, 'o200k_base');
    const ja = countTokens(NEEDLE_JA, 'o200k_base');
    assert.ok(ja > en, `expected JA ${ja} > EN ${en}`);
    const cmp = compareEncodings(NEEDLE_JA);
    assert.equal(cmp.o200k.count, ja);
    assert.ok(cmp.cl100k.count >= ja, 'cl100k should not be more compact on this Japanese sentence');
  });

  it('adds ChatML wrapping tokens on top of the raw content', () => {
    const system = 'You are a precise assistant.';
    const user = 'How long is the warranty?';
    const raw = countTokens(system) + countTokens(user);
    const chat = chatTokenCount([
      { role: 'system', content: system },
      { role: 'user', content: user },
    ], 'gpt-4o');
    assert.ok(chat > raw, `chat ${chat} should exceed raw ${raw}`);
    assert.ok(chat - raw >= 6 && chat - raw <= 20);
  });

  it('is deterministic and cache-safe', () => {
    const a = encodeIds(NEEDLE_EN);
    const b = encodeIds(NEEDLE_EN);
    assert.equal(a, b);
    assert.deepEqual([...a], [...encodeIds(NEEDLE_EN)]);
  });
});
