/**
 * Lexical claim support: split an answer into sentences and score each
 * against the packed (kept) context. This is a classical IR method
 * (content-token F1 plus character trigram Jaccard), not an entailment
 * model. Paraphrases without shared wording are a documented failure case.
 */

const STOP = new Set(`
  a an the and or but if then so of to for from in on at by with as is are was were
  be been being it its this that these those you your we our they their i me my
  not no yes do does did doing done have has had having will would can could
  should may might must than too very just about into over after before
`.trim().split(/\s+/));

const SENTENCE_RE = /[^.!?。！？]+[.!?。！？]+|[^.!?。！？]+$/g;

export function splitSentences(text) {
  const src = String(text || '').replace(/\s+/g, ' ').trim();
  if (!src) return [];
  const parts = src.match(SENTENCE_RE) || [src];
  return parts.map((s) => s.trim()).filter(Boolean);
}

export function contentTokens(text) {
  const raw = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff'+]+/g, ' ')
    .trim();
  if (!raw) return [];
  return raw.split(/\s+/).filter((tok) => tok && !STOP.has(tok) && tok.length > 1);
}

function bag(tokens) {
  const m = new Map();
  for (const t of tokens) m.set(t, (m.get(t) || 0) + 1);
  return m;
}

function tokenF1(a, b) {
  const A = bag(a);
  const B = bag(b);
  let overlap = 0;
  let aN = 0;
  let bN = 0;
  for (const n of A.values()) aN += n;
  for (const n of B.values()) bN += n;
  for (const [t, n] of A) overlap += Math.min(n, B.get(t) || 0);
  if (aN === 0 || bN === 0) return 0;
  const prec = overlap / aN;
  const rec = overlap / bN;
  if (prec + rec === 0) return 0;
  return (2 * prec * rec) / (prec + rec);
}

function charNgrams(text, n = 3) {
  const s = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const out = [];
  if (s.length < n) {
    if (s) out.push(s);
    return out;
  }
  for (let i = 0; i <= s.length - n; i += 1) out.push(s.slice(i, i + n));
  return out;
}

export function jaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  if (A.size === 0 && B.size === 0) return 1;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter += 1;
  const union = A.size + B.size - inter;
  return union === 0 ? 0 : inter / union;
}

export const SUPPORT_STRONG = 0.45;
export const SUPPORT_WEAK = 0.22;

export function labelSupport(score) {
  if (score >= SUPPORT_STRONG) return 'supported';
  if (score >= SUPPORT_WEAK) return 'weak';
  return 'unsupported';
}

function tokenPrecision(claimToks, contextToks) {
  if (claimToks.length === 0) return 0;
  const B = bag(contextToks);
  let hit = 0;
  for (const t of claimToks) if (B.get(t)) hit += 1;
  return hit / claimToks.length;
}

function trigramPrecision(claim, context) {
  const A = charNgrams(claim, 3);
  if (A.length === 0) return 0;
  const B = new Set(charNgrams(context, 3));
  let hit = 0;
  for (const g of A) if (B.has(g)) hit += 1;
  return hit / A.length;
}

function bestChunkF1(claim, context) {
  const chunks = String(context || '').split(/\n#{1,3}\s+|\n\n/);
  const claimToks = contentTokens(claim);
  let best = tokenF1(claimToks, contentTokens(context));
  for (const chunk of chunks) {
    if (!chunk.trim()) continue;
    const s = tokenF1(claimToks, contentTokens(chunk));
    if (s > best) best = s;
  }
  return best;
}

/**
 * Longest run of consecutive claim words that appears verbatim (case
 * insensitive) in the context, as a fraction of the claim's word count.
 * This is what keeps a huge haystack from "supporting" a sentence just
 * because the same loose vocabulary appears somewhere else.
 */
export function longestPhraseRatio(claim, context) {
  const words = String(claim || '').toLowerCase().match(/[a-z0-9\u3040-\u30ff\u4e00-\u9fff']+/g) || [];
  const hay = String(context || '').toLowerCase();
  if (words.length === 0 || !hay) return 0;
  for (let n = words.length; n >= 1; n -= 1) {
    for (let i = 0; i <= words.length - n; i += 1) {
      const phrase = words.slice(i, i + n).join(' ');
      if (hay.includes(phrase)) return n / words.length;
    }
  }
  return 0;
}

/**
 * Score a claim against a (possibly long) packed context.
 * Precision vs the whole context stays high for a verbatim quote;
 * F1 against the whole haystack would be washed out by length, so we also
 * take the best per-chunk F1.
 */
export function scoreClaim(claim, context) {
  const claimToks = contentTokens(claim);
  const ctxToks = contentTokens(context);
  const precision = tokenPrecision(claimToks, ctxToks);
  const tri = trigramPrecision(claim, context);
  const f1 = bestChunkF1(claim, context);
  const phrase = longestPhraseRatio(claim, context);
  // A long verbatim span wins. Otherwise phrase coverage dominates so
  // leftover vocabulary in a huge window cannot look "supported".
  const score = Math.max(phrase, 0.25 * precision + 0.15 * tri + 0.15 * f1 + 0.45 * phrase);
  return { score, f1, precision, trigram: tri, phrase, label: labelSupport(score) };
}

export function scoreAnswer(answer, context) {
  const sentences = splitSentences(answer);
  const claims = sentences.map((text) => ({ text, ...scoreClaim(text, context) }));
  const mean = claims.length === 0
    ? 0
    : claims.reduce((s, c) => s + c.score, 0) / claims.length;
  return { claims, mean, label: labelSupport(mean) };
}

/**
 * Greedy trim: keep the needle, keep chunks most similar to the question,
 * drop a later chunk when it heavily overlaps an already-kept one.
 */
export function trimChunks(chunks, question, { overlap = 0.4, minKeep = 1 } = {}) {
  const qTok = contentTokens(question);
  const scored = chunks.map((chunk, index) => ({
    chunk,
    index,
    rel: jaccard(contentTokens(chunk.text), qTok),
  }));
  const needle = scored.filter((s) => s.chunk.isNeedle);
  const rest = scored.filter((s) => !s.chunk.isNeedle).sort((a, b) => b.rel - a.rel || a.index - b.index);
  const kept = [];
  const dropped = [];
  const keptNgrams = [];
  const keptTokens = [];
  for (const row of rest) {
    const grams = charNgrams(row.chunk.text, 5);
    const toks = contentTokens(row.chunk.text);
    const tooClose = keptNgrams.some((g, i) => (
      jaccard(grams, g) >= overlap || jaccard(toks, keptTokens[i]) >= overlap
    ));
    if (tooClose && kept.length >= minKeep) dropped.push(row.chunk);
    else {
      kept.push(row);
      keptNgrams.push(grams);
      keptTokens.push(toks);
    }
  }
  // Restore original relative order, re-insert the needle in its original
  // position among the surviving fillers as closely as possible later.
  kept.sort((a, b) => a.index - b.index);
  const ordered = kept.map((k) => k.chunk);
  for (const n of needle) {
    const pos = Math.min(n.index, ordered.length);
    ordered.splice(pos, 0, n.chunk);
  }
  return { kept: ordered, dropped: dropped.map((c) => c.id || c.title) };
}
