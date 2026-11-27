import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { insertNeedle, packContext } from '../public/js/core/pack.js';
import { fillerChunks, needleChunk, SYSTEM_EN, QUESTION_EN } from '../public/js/core/corpus.js';

function packAt(depth, chunks = 12, modelId = 'gpt-4o', completion = 400) {
  return packContext({
    system: SYSTEM_EN,
    fillers: fillerChunks(chunks),
    needle: needleChunk('en'),
    question: QUESTION_EN,
    depthPct: depth,
    modelId,
    completionTokens: completion,
  });
}

describe('packing and insertion', () => {
  it('inserts the needle at the start, middle, and end', () => {
    const fillers = fillerChunks(10);
    const needle = needleChunk('en');
    assert.equal(insertNeedle(fillers, needle, 0).chunks[0].isNeedle, true);
    assert.equal(insertNeedle(fillers, needle, 100).chunks[10].isNeedle, true);
    const mid = insertNeedle(fillers, needle, 50);
    assert.equal(mid.insertIndex, 5);
    assert.equal(mid.chunks[5].isNeedle, true);
    assert.equal(mid.chunks.filter((c) => c.isNeedle).length, 1);
  });

  it('counts official chat tokens and keeps the needle in a 12-chunk GPT-4o pack', () => {
    const p = packAt(50, 12);
    assert.equal(p.model.id, 'gpt-4o');
    assert.ok(p.inputTokens > 500);
    assert.ok(p.inputTokens < p.cap);
    assert.equal(p.fits, true);
    assert.equal(p.needleKept, true);
    assert.equal(p.droppedFromFront, 0);
  });

  it('moves the needle toward the end as depth increases', () => {
    const a = packAt(0, 12);
    const b = packAt(50, 12);
    const c = packAt(100, 12);
    assert.ok(a.needleRelPos < b.needleRelPos);
    assert.ok(b.needleRelPos < c.needleRelPos);
    assert.ok(a.needleRelPos < 0.2);
    assert.ok(c.needleRelPos > 0.8);
    assert.equal(a.inputTokens, c.inputTokens);
  });

  it('drops early chunks — and a front-loaded needle — when the pack overflows GPT-4o', () => {
    const p = packAt(0, 64, 'gpt-4o', 400);
    // If 64 chunks is not yet enough, the test should fail so we can pad.
    assert.equal(p.overflowed, true, `tokens=${p.inputTokens} cap=${p.cap}`);
    assert.ok(p.droppedFromFront > 0);
    assert.equal(p.needleKept, false);
    assert.ok(p.inputTokens <= p.cap);
  });

  it('keeps the same overflow pack on GPT-5.4 because the window is larger', () => {
    const four = packAt(0, 64, 'gpt-4o', 400);
    const big = packAt(0, 64, 'gpt-5.4', 400);
    assert.equal(big.needleKept, true);
    assert.equal(big.overflowed, false);
    assert.ok(big.inputTokens > four.inputTokens);
    assert.ok(big.cap > 1_000_000 - 400);
  });
});
