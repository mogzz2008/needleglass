/** Encode and restore a Needleglass view in the URL hash. */

const VERSION = 1;

export function toState(view) {
  return {
    v: VERSION,
    p: view.presetId,
    m: view.modelId,
    d: view.depth,
    c: view.chunks,
    o: view.completion,
    n: view.volume,
    t: view.trimmed ? 1 : 0,
  };
}

export function encodeState(view) {
  const json = JSON.stringify(toState(view));
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64;
}

export function decodeState(hash) {
  if (!hash) return null;
  const raw = String(hash).replace(/^#/, '').trim();
  if (!raw) return null;
  try {
    const padded = raw.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((raw.length + 3) % 4);
    const bin = atob(padded);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);
    if (!data || data.v !== VERSION) return null;
    return {
      presetId: data.p,
      modelId: data.m,
      depth: data.d,
      chunks: data.c,
      completion: data.o,
      volume: data.n,
      trimmed: data.t === 1,
    };
  } catch {
    return null;
  }
}

export function applyHash(hash, fallback) {
  return decodeState(hash) || fallback;
}

export function shareUrl(
  view,
  base = (typeof location !== 'undefined' ? location.origin + location.pathname : 'https://mogzz2008.github.io/needleglass/'),
) {
  const url = base.endsWith('/') || base.endsWith('.html') ? base : `${base}/`;
  return `${url}#${encodeState(view)}`;
}

export function exportReport(result) {
  const { view, model, pack, find, price, support } = result;
  return {
    app: 'needleglass',
    version: VERSION,
    asOf: '2026-11-27',
    view,
    model: {
      id: model.id,
      name: model.name,
      encoding: model.encoding,
      contextWindow: model.contextWindow,
      maxInput: pack.cap,
      inputPerMillion: model.inputPerMillion,
      outputPerMillion: model.outputPerMillion,
    },
    pack: {
      inputTokens: pack.inputTokens,
      droppedFromFront: pack.droppedFromFront,
      overflowed: pack.overflowed,
      needleKept: pack.needleKept,
      needleRelPos: pack.needleRelPos,
      chunkIds: pack.chunks.map((c) => c.id),
    },
    findability: find,
    price,
    support: {
      mean: support.mean,
      label: support.label,
      claims: support.claims.map((c) => ({ text: c.text, score: c.score, label: c.label })),
    },
  };
}
