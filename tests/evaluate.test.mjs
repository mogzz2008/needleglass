import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, normalizeView } from '../public/js/core/evaluate.js';
import { formatPercent, formatUsd, formatTokens } from '../public/js/core/format.js';
import { PRESETS } from '../public/js/core/presets.js';

describe('evaluate presets', () => {
  it('normalizes unknown values onto the bloated default', () => {
    const v = normalizeView({ depth: 999, chunks: -4, presetId: 'nope' });
    assert.equal(v.presetId, 'bloated');
    assert.equal(v.modelId, 'gpt-4o');
    assert.equal(v.depth, 100);
    assert.equal(v.chunks, 1);
  });

  it('gives every official preset a kept or honestly-truncated needle', () => {
    assert.equal(PRESETS.length, 4);
    for (const p of PRESETS) {
      const r = evaluate({ presetId: p.id });
      assert.equal(r.view.presetId, p.id, p.id);
      assert.ok(r.pack.inputTokens > 0, p.id);
      assert.ok(r.price.volumeUsd > 0, p.id);
      assert.ok(r.encodings.length >= 4, p.id);
    }
  });

  it('makes lean cheaper and more findable than bloated on GPT-4o', () => {
    const bloated = evaluate({ presetId: 'bloated' });
    const lean = evaluate({ presetId: 'lean' });
    assert.equal(bloated.pack.needleKept, true);
    assert.equal(lean.pack.needleKept, true);
    assert.ok(lean.pack.inputTokens < bloated.pack.inputTokens);
    assert.ok(lean.price.volumeUsd < bloated.price.volumeUsd);
    assert.ok(lean.find.score > bloated.find.score);
    assert.ok(bloated.find.score < 0.5);
    assert.ok(lean.find.score > 0.7);
    // Hero strings are stable for the default bloated pack.
    assert.ok(formatTokens(bloated.pack.inputTokens).includes(','));
    assert.ok(formatUsd(bloated.price.volumeUsd).startsWith('$'));
    assert.ok(formatPercent(bloated.find.score, 0).endsWith('%'));
    assert.equal(bloated.support.claims[0].label, 'supported');
    assert.equal(bloated.support.claims[1].label, 'unsupported');
  });

  it('shows the Japanese warranty using more o200k tokens than the English one', () => {
    const r = evaluate({ presetId: 'cjk' });
    const en = r.encodings.find((e) => e.id === 'warranty');
    const ja = r.encodings.find((e) => e.id === 'japanese');
    assert.ok(en && ja);
    assert.ok(ja.o200k.count > en.o200k.count, `ja ${ja.o200k.count} vs en ${en.o200k.count}`);
  });

  it('sets findability to 0 on the overflow preset for GPT-4o, and recovers on GPT-5.4', () => {
    const over = evaluate({ presetId: 'overflow' });
    assert.equal(over.pack.needleKept, false);
    assert.equal(over.find.score, 0);
    assert.equal(over.find.reason, 'truncated');
    const rescued = evaluate({ presetId: 'overflow', modelId: 'gpt-5.4' });
    assert.equal(rescued.pack.needleKept, true);
    assert.ok(rescued.find.score > 0);
  });

  it('updates cost when the volume slider changes, without changing tokens', () => {
    const a = evaluate({ presetId: 'bloated', volume: 1000 });
    const b = evaluate({ presetId: 'bloated', volume: 2000 });
    assert.equal(a.pack.inputTokens, b.pack.inputTokens);
    assert.equal(b.price.volumeUsd, a.price.volumeUsd * 2);
  });

  it('updates findability when depth changes, without changing tokens or cost', () => {
    const mid = evaluate({ presetId: 'bloated', depth: 50 });
    const end = evaluate({ presetId: 'bloated', depth: 100 });
    assert.equal(mid.pack.inputTokens, end.pack.inputTokens);
    assert.equal(mid.price.volumeUsd, end.price.volumeUsd);
    assert.ok(end.find.score > mid.find.score);
  });
});
