/**
 * One-shot evaluation of a Needleglass view: pack, price, findability,
 * encoding samples, and optional claim support.
 */

import { getModel, priceVolume } from './models.js';
import { packContext } from './pack.js';
import { findability, findabilityCurve } from './findability.js';
import { compareEncodings } from './tokenize.js';
import { scoreAnswer, trimChunks } from './support.js';
import { fillerChunks, japaneseFillers, needleChunk } from './corpus.js';
import { getPreset } from './presets.js';
import { clamp } from './format.js';
import { ENCODING_SAMPLES } from './corpus.js';

export const SLIDERS = {
  depth: { min: 0, max: 100, step: 1 },
  chunks: { min: 1, max: 64, step: 1 },
  completion: { min: 50, max: 2000, step: 50 },
  volume: { min: 100, max: 20000, step: 100 },
};

export function normalizeView(raw = {}) {
  const preset = getPreset(raw.presetId);
  return {
    presetId: preset.id,
    modelId: raw.modelId || preset.modelId,
    depth: clamp(raw.depth ?? preset.depth, SLIDERS.depth.min, SLIDERS.depth.max),
    chunks: Math.round(clamp(raw.chunks ?? preset.chunks, SLIDERS.chunks.min, SLIDERS.chunks.max)),
    completion: Math.round(clamp(raw.completion ?? preset.completion, SLIDERS.completion.min, SLIDERS.completion.max)),
    volume: Math.round(clamp(raw.volume ?? preset.volume, SLIDERS.volume.min, SLIDERS.volume.max)),
    trimmed: Boolean(raw.trimmed),
    answer: raw.answer ?? preset.answer,
  };
}

export function materialsFor(view) {
  const preset = getPreset(view.presetId);
  const lang = preset.lang || 'en';
  let fillers;
  if (lang === 'ja') {
    const base = japaneseFillers();
    fillers = base.slice(0, Math.min(view.chunks, base.length));
    // If the slider asks for more than the Japanese core set, wrap in
    // English archive fillers after the Japanese docs so the count holds.
    if (view.chunks > base.length) {
      fillers = fillers.concat(fillerChunks(view.chunks - base.length));
    }
  } else {
    fillers = fillerChunks(view.chunks);
  }
  let needle = needleChunk(lang);
  if (view.trimmed) {
    const inserted = [...fillers];
    const { kept } = trimChunks(
      [...inserted, needle],
      preset.question,
    );
    fillers = kept.filter((c) => !c.isNeedle);
    const still = kept.find((c) => c.isNeedle);
    if (still) needle = still;
  }
  return {
    preset,
    lang,
    system: preset.system,
    question: preset.question,
    fillers,
    needle,
  };
}

export function evaluate(rawView, { lite = false, previous } = {}) {
  const view = normalizeView(rawView);
  const model = getModel(view.modelId);
  const mat = materialsFor(view);
  const pack = packContext({
    system: mat.system,
    fillers: mat.fillers,
    needle: mat.needle,
    question: mat.question,
    depthPct: view.depth,
    modelId: view.modelId,
    completionTokens: view.completion,
  });
  const find = findability({
    needleKept: pack.needleKept,
    relPos: pack.needleRelPos ?? 0.5,
    keptTokens: pack.keptTokens,
  });
  const price = priceVolume(model, pack.inputTokens, view.completion, view.volume);
  const support = (lite && previous?.support)
    ? previous.support
    : scoreAnswer(view.answer || '', pack.keptContextText);
  const encodings = (lite && previous?.encodings)
    ? previous.encodings
    : ENCODING_SAMPLES.map((s) => ({ id: s.id, ...compareEncodings(s.text) }));
  const curve = findabilityCurve(pack.keptTokens, 24);
  const fill = pack.cap > 0 ? pack.inputTokens / pack.cap : 1;
  return {
    view,
    model,
    pack,
    find,
    price,
    support,
    encodings,
    curve,
    fill,
    fillClamped: Math.min(1, fill),
  };
}
