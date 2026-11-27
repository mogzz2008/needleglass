/**
 * Thin wrapper around the vendored gpt-tokenizer (o200k_base + cl100k_base).
 * All encoding is synchronous, deterministic, and cached by (encoding, text).
 */

import * as o200k from '../../vendor/gpt-tokenizer/encoding/o200k_base.js';
import * as cl100k from '../../vendor/gpt-tokenizer/encoding/cl100k_base.js';

const APIS = {
  o200k_base: o200k,
  cl100k_base: cl100k,
};

const encodeCache = new Map();
const pieceCache = new Map();

export function getApi(encoding = 'o200k_base') {
  const api = APIS[encoding];
  if (!api) throw new Error(`Unknown encoding: ${encoding}`);
  return api;
}

export function encodeIds(text, encoding = 'o200k_base') {
  const key = `${encoding}\0${text}`;
  const hit = encodeCache.get(key);
  if (hit) return hit;
  const ids = getApi(encoding).encode(String(text ?? ''));
  encodeCache.set(key, ids);
  return ids;
}

export function countTokens(text, encoding = 'o200k_base') {
  return encodeIds(text, encoding).length;
}

export function decodeIds(ids, encoding = 'o200k_base') {
  return getApi(encoding).decode(ids);
}

export function tokenPieces(text, encoding = 'o200k_base') {
  const key = `${encoding}\0${text}`;
  const hit = pieceCache.get(key);
  if (hit) return hit;
  const ids = encodeIds(text, encoding);
  const api = getApi(encoding);
  let charAt = 0;
  const pieces = ids.map((id) => {
    const tokenText = api.decode([id]);
    const piece = {
      id,
      text: tokenText,
      charStart: charAt,
      charEnd: charAt + tokenText.length,
    };
    charAt += tokenText.length;
    return piece;
  });
  pieceCache.set(key, pieces);
  return pieces;
}

/**
 * Official ChatML-style tokenisation used by OpenAI chat models,
 * including the per-message wrappers and the assistant priming tokens.
 * `modelId` must be a name gpt-tokenizer recognises (e.g. 'gpt-4o').
 */
export function encodeChat(messages, modelId, encoding = 'o200k_base') {
  return getApi(encoding).encodeChat(messages, modelId);
}

export function chatTokenCount(messages, modelId, encoding = 'o200k_base') {
  return encodeChat(messages, modelId, encoding).length;
}

/** Compare two public encodings on the same string. */
export function compareEncodings(text) {
  const o = tokenPieces(text, 'o200k_base');
  const c = tokenPieces(text, 'cl100k_base');
  return {
    text,
    o200k: { count: o.length, pieces: o },
    cl100k: { count: c.length, pieces: c },
    ratio: c.length === 0 ? 1 : o.length / c.length,
  };
}

export function clearTokenCache() {
  encodeCache.clear();
  pieceCache.clear();
}
