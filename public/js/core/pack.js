/**
 * Pack a system prompt, retrieved chunks, and a question into a chat prompt,
 * count official ChatML tokens, and drop the earliest retrieved chunks when
 * the pack does not fit the model's input cap.
 */

import { chatTokenCount, countTokens, encodeIds, decodeIds, tokenPieces } from './tokenize.js';
import { getModel, maxInputTokens } from './models.js';
import { clamp } from './format.js';
import { needleChunk } from './corpus.js';

const packCache = new Map();

export function insertNeedle(fillers, needle, depthPct) {
  const items = fillers.slice();
  const pos = items.length === 0
    ? 0
    : Math.round(clamp(depthPct, 0, 100) / 100 * items.length);
  items.splice(pos, 0, needle);
  return { chunks: items, insertIndex: pos };
}

export function buildUserText(chunks, question) {
  const header = '# Retrieved context\n\n';
  const parts = [];
  let cursor = header.length;
  for (let i = 0; i < chunks.length; i += 1) {
    const text = chunks[i].text;
    const gap = i === 0 ? 0 : 2; // '\n\n'
    if (i > 0) cursor += 2;
    parts.push({
      id: chunks[i].id,
      title: chunks[i].title,
      isNeedle: Boolean(chunks[i].isNeedle),
      text,
      charStart: cursor,
      charEnd: cursor + text.length,
    });
    cursor += text.length;
    void gap;
  }
  const mid = header + chunks.map((c) => c.text).join('\n\n');
  const qHeader = '\n\n# Question\n\n';
  const qStart = mid.length + qHeader.length;
  const userText = mid + qHeader + question;
  return {
    userText,
    parts,
    question: {
      id: 'question',
      title: 'Question',
      isNeedle: false,
      text: question,
      charStart: qStart,
      charEnd: qStart + question.length,
    },
  };
}

function chatMessages(system, userText) {
  return [
    { role: 'system', content: system },
    { role: 'user', content: userText },
  ];
}

function locateNeedle(userText, parts, encoding) {
  const needle = parts.find((p) => p.isNeedle);
  if (!needle) {
    return { present: false, tokenStart: null, tokenEnd: null, relPos: null };
  }
  const prefixIds = encodeIds(userText.slice(0, needle.charStart), encoding);
  const uptoIds = encodeIds(userText.slice(0, needle.charEnd), encoding);
  return {
    present: true,
    tokenStart: prefixIds.length,
    tokenEnd: uptoIds.length,
    relPos: null,
  };
}

/**
 * Build a fitted pack. Drops earliest retrieved chunks first (never the
 * question, never the system prompt) until the official chat token count
 * is at or under the model's input cap.
 */
export function packContext({
  system,
  fillers,
  needle,
  question,
  depthPct,
  modelId,
  completionTokens,
}) {
  const cacheKey = JSON.stringify({
    system,
    fillerIds: (fillers || []).map((c) => c.id),
    needleId: (needle || needleChunk('en')).id,
    question,
    depthPct,
    modelId,
    completionTokens,
  });
  const cached = packCache.get(cacheKey);
  if (cached) return cached;

  const model = getModel(modelId);
  const encoding = model.encoding;
  const cap = maxInputTokens(model, completionTokens);
  const { chunks: fullChunks, insertIndex } = insertNeedle(fillers, needle || needleChunk('en'), depthPct);

  const measure = (droppedFromFront) => {
    const used = fullChunks.slice(droppedFromFront);
    const built = buildUserText(used, question);
    const tokens = chatTokenCount(chatMessages(system, built.userText), model.id, encoding);
    return { used, built, tokens, droppedFromFront };
  };

  let best = measure(0);
  if (best.tokens > cap) {
    let lo = 0;
    let hi = fullChunks.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      const trial = measure(mid);
      if (trial.tokens <= cap) {
        hi = mid;
        best = trial;
      } else {
        lo = mid + 1;
      }
    }
    best = measure(lo);
  }

  const { used, built, tokens, droppedFromFront } = best;

  const needleKept = used.some((c) => c.isNeedle);
  const needleLoc = locateNeedle(built.userText, built.parts, encoding);
  // Position is the needle's midpoint within the user message tokens
  // (retrieved context + question). That is the span Liu et al. vary
  // when they move a relevant document through a long context.
  const userTokenCount = countTokens(built.userText, encoding);
  const needleMid = needleLoc.present
    ? (needleLoc.tokenStart + needleLoc.tokenEnd) / 2
    : null;
  const relPos = needleKept && needleMid !== null && userTokenCount > 0
    ? clamp(needleMid / userTokenCount, 0, 1)
    : null;

  const result = {
    model,
    encoding,
    cap,
    system,
    question,
    userText: built.userText,
    messages: chatMessages(system, built.userText),
    chunks: used,
    allChunks: fullChunks,
    insertIndex,
    droppedFromFront,
    overflowed: droppedFromFront > 0 || tokens > cap,
    fits: tokens <= cap,
    inputTokens: tokens,
    keptTokens: tokens,
    needleKept,
    needleRelPos: relPos,
    needleTokenStart: needleLoc.tokenStart,
    needleTokenEnd: needleLoc.tokenEnd,
    parts: built.parts,
    keptContextText: used.map((c) => c.text).join('\n\n'),
  };
  packCache.set(cacheKey, result);
  return result;
}

export function piecesForText(text, encoding, limit = 120) {
  const pieces = tokenPieces(text, encoding);
  if (pieces.length <= limit) return { pieces, truncated: false, total: pieces.length };
  const head = Math.ceil(limit * 0.6);
  const tail = limit - head;
  return {
    pieces: [...pieces.slice(0, head), ...pieces.slice(-tail)],
    truncated: true,
    cutAfter: head,
    total: pieces.length,
  };
}

export function decodeOne(id, encoding) {
  return decodeIds([id], encoding);
}
