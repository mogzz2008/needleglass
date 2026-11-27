import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clamp, formatTokens, formatPercent, formatUsd, roundTo } from '../public/js/core/format.js';

describe('format', () => {
  it('clamps and treats non-finite as the minimum', () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-2, 0, 10), 0);
    assert.equal(clamp(99, 0, 10), 10);
    assert.equal(clamp(Number.NaN, 0, 10), 0);
  });

  it('formats token counts with grouping', () => {
    assert.equal(formatTokens(0), '0');
    assert.equal(formatTokens(1280), '1,280');
    assert.equal(formatTokens(128000), '128,000');
  });

  it('formats percents with half-up rounding', () => {
    assert.equal(formatPercent(0.38, 0), '38%');
    assert.equal(formatPercent(0.344, 0), '34%');
    assert.equal(formatPercent(0.1934, 1), '19.3%');
    assert.equal(formatPercent(0.075, 2), '7.50%');
  });

  it('formats dollars the way the hero shows them', () => {
    assert.equal(formatUsd(0), '$0.00');
    assert.equal(formatUsd(13.75), '$13.75');
    assert.equal(formatUsd(1000), '$1,000');
    assert.equal(formatUsd(1248.4), '$1,248.40');
    assert.equal(formatUsd(0.004), '$0.00');
    assert.equal(roundTo(1.255, 2), 1.26);
  });
});
