/**
 * Research-inspired findability prior for a fact ("needle") packed into a
 * long context ("haystack").
 *
 * Liu et al. 2023, "Lost in the Middle: How Language Models Use Long
 * Contexts" (https://arxiv.org/abs/2307.03172), document a U-shaped use of
 * long context: models are much better at using information at the very
 * start or the very end of the input than information buried in the middle.
 *
 * Needleglass turns that published pattern into a transparent lab prior.
 * It is not a prediction of any one model's measured accuracy, and it does
 * not run a language model. If the needle was dropped to fit the window,
 * findability is zero.
 */

import { clamp } from './format.js';

/** Findability assigned to a needle sitting at the exact midpoint. */
export const MID_FLOOR = 0.38;

/** Mild length coefficient: 0.08 of each log10(keptTokens / 1000). */
export const LENGTH_COEFF = 0.08;

export function positionPrior(relPos) {
  const p = clamp(relPos, 0, 1);
  const fromMid = 2 * (p - 0.5);
  return MID_FLOOR + (1 - MID_FLOOR) * fromMid * fromMid;
}

export function lengthFactor(keptTokens) {
  const n = Math.max(1, Number(keptTokens) || 1);
  return 1 / (1 + Math.log10(Math.max(1, n / 1000)) * LENGTH_COEFF);
}

export function findability({ needleKept, relPos, keptTokens }) {
  if (!needleKept) {
    return {
      score: 0,
      positionPrior: 0,
      lengthFactor: lengthFactor(keptTokens),
      reason: 'truncated',
    };
  }
  const pos = positionPrior(relPos);
  const len = lengthFactor(keptTokens);
  const score = clamp(pos * len, 0, 1);
  return {
    score,
    positionPrior: pos,
    lengthFactor: len,
    reason: 'kept',
  };
}

/** 0..1 samples of the U-curve, already multiplied by the length factor. */
export function findabilityCurve(keptTokens, steps = 24) {
  const len = lengthFactor(keptTokens);
  const out = [];
  for (let i = 0; i <= steps; i += 1) {
    const relPos = i / steps;
    out.push({ relPos, score: clamp(positionPrior(relPos) * len, 0, 1) });
  }
  return out;
}
