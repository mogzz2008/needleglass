/**
 * Official OpenAI list prices and context windows, snapshotted 27 Nov 2026.
 * Figures are taken from the public model and pricing pages cited below —
 * they are not estimates. Tokenization uses the public o200k_base encoding
 * (tiktoken / gpt-tokenizer), which OpenAI documents for GPT-4o and which
 * subsequent GPT-5 / GPT-5.4 chat models also map to.
 */

export const PRICING_AS_OF = '2026-11-27';

export const SOURCES = {
  pricing: 'https://developers.openai.com/api/docs/pricing',
  tiktoken: 'https://github.com/openai/tiktoken/blob/main/tiktoken/model.py',
  cookbook: 'https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken',
  lostInTheMiddle: 'https://arxiv.org/abs/2307.03172',
  gpt4o: 'https://developers.openai.com/api/docs/models/gpt-4o',
  gpt4oMini: 'https://developers.openai.com/api/docs/models/gpt-4o-mini',
  gpt41: 'https://developers.openai.com/api/docs/models/gpt-4.1',
  gpt5mini: 'https://developers.openai.com/api/docs/models/gpt-5-mini',
  gpt54: 'https://developers.openai.com/api/docs/models/gpt-5.4',
  gpt54mini: 'https://developers.openai.com/api/docs/models/gpt-5.4-mini',
};

/** @typedef {{
 *  id: string,
 *  name: string,
 *  short: string,
 *  encoding: 'o200k_base',
 *  contextWindow: number,
 *  maxInput?: number,
 *  maxOutput: number,
 *  inputPerMillion: number,
 *  outputPerMillion: number,
 *  cachedInputPerMillion?: number,
 *  longContextAfter?: number,
 *  longInputMultiplier?: number,
 *  longOutputMultiplier?: number,
 *  source: string,
 * }} ModelSpec */

/** @type {ModelSpec[]} */
export const MODELS = [
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    short: '4o',
    encoding: 'o200k_base',
    contextWindow: 128_000,
    maxOutput: 16_384,
    inputPerMillion: 2.5,
    outputPerMillion: 10,
    cachedInputPerMillion: 1.25,
    source: SOURCES.gpt4o,
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o mini',
    short: '4o mini',
    encoding: 'o200k_base',
    contextWindow: 128_000,
    maxOutput: 16_384,
    inputPerMillion: 0.15,
    outputPerMillion: 0.6,
    cachedInputPerMillion: 0.075,
    source: SOURCES.gpt4oMini,
  },
  {
    id: 'gpt-4.1',
    name: 'GPT-4.1',
    short: '4.1',
    encoding: 'o200k_base',
    contextWindow: 1_047_576,
    maxOutput: 32_768,
    inputPerMillion: 2,
    outputPerMillion: 8,
    cachedInputPerMillion: 0.5,
    source: SOURCES.gpt41,
  },
  {
    id: 'gpt-5-mini',
    name: 'GPT-5 mini',
    short: '5 mini',
    encoding: 'o200k_base',
    contextWindow: 400_000,
    maxInput: 272_000,
    maxOutput: 128_000,
    inputPerMillion: 0.25,
    outputPerMillion: 2,
    cachedInputPerMillion: 0.025,
    source: SOURCES.gpt5mini,
  },
  {
    id: 'gpt-5.4-mini',
    name: 'GPT-5.4 mini',
    short: '5.4 mini',
    encoding: 'o200k_base',
    contextWindow: 400_000,
    maxInput: 272_000,
    maxOutput: 128_000,
    inputPerMillion: 0.75,
    outputPerMillion: 4.5,
    cachedInputPerMillion: 0.075,
    source: SOURCES.gpt54mini,
  },
  {
    id: 'gpt-5.4',
    name: 'GPT-5.4',
    short: '5.4',
    encoding: 'o200k_base',
    contextWindow: 1_050_000,
    maxOutput: 128_000,
    inputPerMillion: 2.5,
    outputPerMillion: 15,
    cachedInputPerMillion: 0.25,
    longContextAfter: 272_000,
    longInputMultiplier: 2,
    longOutputMultiplier: 1.5,
    source: SOURCES.gpt54,
  },
];

export const DEFAULT_MODEL_ID = 'gpt-4o';

const byId = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id) {
  return byId.get(id) || byId.get(DEFAULT_MODEL_ID);
}

/**
 * Hard cap on tokens the model will accept as input for this call,
 * reserving room for the planned completion.
 */
export function maxInputTokens(model, completionTokens = 0) {
  const reserved = Math.min(
    Math.max(0, Number(completionTokens) || 0),
    model.maxOutput,
  );
  const fromWindow = model.contextWindow - reserved;
  const published = model.maxInput ?? fromWindow;
  return Math.max(0, Math.min(published, fromWindow));
}

/**
 * Official list-price cost for one call, in USD.
 * GPT-5.4 prompts with more than 272k input tokens are billed at 2× input
 * and 1.5× output for the whole session, per the official model page.
 */
export function priceCall(model, inputTokens, outputTokens) {
  const input = Math.max(0, Number(inputTokens) || 0);
  const output = Math.max(0, Number(outputTokens) || 0);
  let inputRate = model.inputPerMillion;
  let outputRate = model.outputPerMillion;
  let longContext = false;
  if (model.longContextAfter && input > model.longContextAfter) {
    inputRate *= model.longInputMultiplier ?? 1;
    outputRate *= model.longOutputMultiplier ?? 1;
    longContext = true;
  }
  const inputUsd = (input / 1e6) * inputRate;
  const outputUsd = (output / 1e6) * outputRate;
  return {
    inputUsd,
    outputUsd,
    totalUsd: inputUsd + outputUsd,
    inputRate,
    outputRate,
    longContext,
  };
}

export function priceVolume(model, inputTokens, outputTokens, calls) {
  const one = priceCall(model, inputTokens, outputTokens);
  const n = Math.max(0, Number(calls) || 0);
  return {
    ...one,
    calls: n,
    volumeUsd: one.totalUsd * n,
    volumeInputUsd: one.inputUsd * n,
    volumeOutputUsd: one.outputUsd * n,
  };
}
