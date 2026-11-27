import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, getModel, maxInputTokens, priceCall, priceVolume } from '../public/js/core/models.js';

describe('models catalog', () => {
  it('includes the six official OpenAI models with cited rates', () => {
    assert.equal(MODELS.length, 6);
    const fourO = getModel('gpt-4o');
    assert.equal(fourO.contextWindow, 128000);
    assert.equal(fourO.inputPerMillion, 2.5);
    assert.equal(fourO.outputPerMillion, 10);
    assert.equal(getModel('gpt-5.4').longContextAfter, 272000);
    assert.equal(getModel('missing').id, 'gpt-4o');
  });

  it('reserves completion tokens from the window and honors published max input', () => {
    const fourO = getModel('gpt-4o');
    assert.equal(maxInputTokens(fourO, 400), 128000 - 400);
    const mini = getModel('gpt-5-mini');
    assert.equal(maxInputTokens(mini, 400), 272000); // published max input is tighter than 400k - 400
    // Requested output is capped at the model's 128k max, so the input cap stays 272k.
    assert.equal(maxInputTokens(mini, 200000), 272000);
  });

  it('prices a call from official per-million rates', () => {
    const fourO = getModel('gpt-4o');
    const one = priceCall(fourO, 10_000, 400);
    assert.equal(one.inputUsd, 0.025);
    assert.equal(one.outputUsd, 0.004);
    assert.equal(one.totalUsd, 0.029);
    assert.equal(one.longContext, false);
    const vol = priceVolume(fourO, 10_000, 400, 1000);
    assert.equal(vol.volumeUsd, 29);
  });

  it('applies GPT-5.4 long-context multipliers above 272k input', () => {
    const m = getModel('gpt-5.4');
    const short = priceCall(m, 272000, 400);
    const long = priceCall(m, 272001, 400);
    assert.equal(short.longContext, false);
    assert.equal(long.longContext, true);
    assert.equal(long.inputRate, 5);
    assert.equal(long.outputRate, 22.5);
    assert.ok(long.totalUsd > short.totalUsd);
  });
});
