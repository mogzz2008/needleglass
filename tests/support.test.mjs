import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { splitSentences, scoreClaim, scoreAnswer, trimChunks, labelSupport } from '../public/js/core/support.js';
import { NEEDLE_EN } from '../public/js/core/corpus.js';

describe('claim support and trim', () => {
  it('splits sentences on Latin or Japanese terminators', () => {
    assert.deepEqual(
      splitSentences('Hello there. How are you? Fine!'),
      ['Hello there.', 'How are you?', 'Fine!'],
    );
    assert.equal(splitSentences('保証期間は七年です。登録が必要です。').length, 2);
  });

  it('marks a verbatim warranty sentence as supported', () => {
    const r = scoreClaim(NEEDLE_EN, `Intro.\n\n${NEEDLE_EN}\n\nOutro.`);
    assert.equal(r.label, 'supported');
    assert.ok(r.score >= 0.45);
  });

  it('marks an invented shipping claim as unsupported — a documented failure of lexical overlap would go the other way, but this one shares almost no wording', () => {
    const context = NEEDLE_EN;
    const r = scoreClaim('The sixteenth mayor of Jupiter collects origami submarines at high tide.', context);
    assert.equal(r.label, 'unsupported');
  });

  it('can under-score a true paraphrase, which is a documented failure case', () => {
    const context = 'France’s capital is home to a famous iron tower on the Champ de Mars.';
    const r = scoreClaim('The Eiffel Tower is in Paris.', context);
    assert.ok(r.score < 0.45, `paraphrase score ${r.score} should not look strongly supported`);
  });

  it('scores a mixed three-sentence answer and keeps per-claim labels', () => {
    const answer = [
      NEEDLE_EN,
      'The sixteenth mayor of Jupiter collects origami submarines at high tide.',
      'The kettle bowl is made from hand-blown borosilicate glass and can go in a dishwasher.',
    ].join(' ');
    const r = scoreAnswer(answer, NEEDLE_EN);
    assert.equal(r.claims.length, 3);
    assert.equal(r.claims[0].label, 'supported');
    assert.equal(r.claims[1].label, 'unsupported');
    assert.equal(labelSupport(r.mean), r.label);
  });

  it('trims near-duplicate fillers and keeps the needle', () => {
    const needle = { id: 'n', text: NEEDLE_EN, isNeedle: true };
    const a = { id: 'a', text: 'Ground shipping in the United States usually arrives in three to six business days.', isNeedle: false };
    const b = { id: 'b', text: 'Ground shipping in the United States usually arrives in three to six business days, depending on zip code.', isNeedle: false };
    const c = { id: 'c', text: 'The companion app is optional and does not record audio.', isNeedle: false };
    const { kept, dropped } = trimChunks([a, b, needle, c], 'How long is the warranty?');
    assert.ok(kept.some((x) => x.isNeedle));
    assert.ok(dropped.length >= 1);
    assert.ok(kept.length < 4);
  });
});
