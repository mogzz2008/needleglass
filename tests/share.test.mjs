import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { encodeState, decodeState, applyHash, shareUrl, exportReport } from '../public/js/core/share.js';
import { evaluate, normalizeView } from '../public/js/core/evaluate.js';

describe('share links and export', () => {
  it('round-trips a view through the URL hash', () => {
    const view = normalizeView({
      presetId: 'lean',
      modelId: 'gpt-5-mini',
      depth: 80,
      chunks: 4,
      completion: 200,
      volume: 2500,
      trimmed: true,
    });
    const enc = encodeState(view);
    assert.equal(decodeState(`#${enc}`).presetId, 'lean');
    assert.deepEqual(decodeState(enc), {
      presetId: 'lean',
      modelId: 'gpt-5-mini',
      depth: 80,
      chunks: 4,
      completion: 200,
      volume: 2500,
      trimmed: true,
    });
    assert.equal(decodeState('#not-valid'), null);
    assert.equal(applyHash('#', view), view);
    const url = shareUrl(view, 'https://mogzz2008.github.io/needleglass/');
    assert.ok(url.startsWith('https://mogzz2008.github.io/needleglass/#'));
    assert.equal(decodeState(url.split('#')[1]).modelId, 'gpt-5-mini');
  });

  it('exports a JSON report with the live evaluation numbers', () => {
    const result = evaluate({ presetId: 'lean' });
    const report = exportReport(result);
    assert.equal(report.app, 'needleglass');
    assert.equal(report.view.presetId, 'lean');
    assert.equal(report.pack.needleKept, true);
    assert.equal(report.model.id, 'gpt-4o');
    assert.equal(report.price.calls, 1000);
    assert.ok(report.pack.inputTokens > 0);
  });
});
