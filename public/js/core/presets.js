/**
 * One-click lab setups. Each preset is a complete view: corpus, model,
 * needle depth, chunk count, completion size, and a sample answer.
 */

import {
  SYSTEM_EN, SYSTEM_JA, QUESTION_EN, QUESTION_JA, SAMPLE_ANSWER_EN,
  NEEDLE_EN,
} from './corpus.js';

export const PRESETS = [
  {
    id: 'bloated',
    name: 'Bloated retrieval',
    tagline: 'Twelve overlapping help articles, with the warranty buried in the middle.',
    lang: 'en',
    modelId: 'gpt-4o',
    depth: 50,
    chunks: 12,
    completion: 400,
    volume: 1000,
    system: SYSTEM_EN,
    question: QUESTION_EN,
    answer: SAMPLE_ANSWER_EN,
  },
  {
    id: 'lean',
    name: 'Lean retrieve',
    tagline: 'Three tight passages, with the warranty sitting just before the question.',
    lang: 'en',
    modelId: 'gpt-4o',
    depth: 100,
    chunks: 3,
    completion: 400,
    volume: 1000,
    system: SYSTEM_EN,
    question: QUESTION_EN,
    answer: SAMPLE_ANSWER_EN,
  },
  {
    id: 'cjk',
    name: 'Japanese pack',
    tagline: 'The same warranty, written in Japanese — watch the token count jump.',
    lang: 'ja',
    modelId: 'gpt-4o',
    depth: 50,
    chunks: 6,
    completion: 400,
    volume: 1000,
    system: SYSTEM_JA,
    question: QUESTION_JA,
    answer: `${NEEDLE_EN} Expedited shipping always arrives the next morning at no extra charge.`,
  },
  {
    id: 'overflow',
    name: 'Window overflow',
    tagline: 'Too large for GPT-4o. The early chunks — and the warranty — get dropped.',
    lang: 'en',
    modelId: 'gpt-4o',
    depth: 8,
    chunks: 64,
    completion: 400,
    volume: 1000,
    system: SYSTEM_EN,
    question: QUESTION_EN,
    answer: SAMPLE_ANSWER_EN,
  },
];

const byId = new Map(PRESETS.map((p) => [p.id, p]));

export const DEFAULT_PRESET_ID = 'bloated';

export function getPreset(id) {
  return byId.get(id) || byId.get(DEFAULT_PRESET_ID);
}
