import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MID_FLOOR, positionPrior, lengthFactor, findability, findabilityCurve } from '../public/js/core/findability.js';
import { formatPercent } from '../public/js/core/format.js';

describe('findability prior', () => {
  it('is U-shaped: edges near 1, midpoint equals MID_FLOOR', () => {
    assert.equal(positionPrior(0), 1);
    assert.equal(positionPrior(1), 1);
    assert.equal(positionPrior(0.5), MID_FLOOR);
    assert.ok(positionPrior(0.25) > positionPrior(0.5));
    assert.ok(positionPrior(0.75) > positionPrior(0.5));
    assert.equal(positionPrior(0.25), positionPrior(0.75));
  });

  it('returns 0 when the needle was truncated out of the window', () => {
    const r = findability({ needleKept: false, relPos: 1, keptTokens: 1000 });
    assert.equal(r.score, 0);
    assert.equal(r.reason, 'truncated');
  });

  it('applies a mild length penalty and stays in 0..1', () => {
    const short = findability({ needleKept: true, relPos: 0.5, keptTokens: 1000 });
    const long = findability({ needleKept: true, relPos: 0.5, keptTokens: 20000 });
    assert.ok(short.score > long.score);
    assert.ok(long.score > 0.3);
    assert.ok(long.score < 0.38);
    assert.equal(formatPercent(long.score, 0), '34%');
    assert.equal(lengthFactor(1000), 1);
  });

  it('emits a symmetric curve of 25 samples', () => {
    const curve = findabilityCurve(1000, 24);
    assert.equal(curve.length, 25);
    assert.equal(curve[0].score, curve[24].score);
    assert.ok(curve[12].score < curve[0].score);
  });
});
