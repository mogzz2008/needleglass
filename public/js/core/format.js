/** Formatting helpers shared by the UI and tests. */

export function clamp(n, min, max) {
  const x = Number(n);
  if (!Number.isFinite(x)) return min;
  return Math.min(max, Math.max(min, x));
}

export function roundTo(n, digits = 0) {
  const x = Number(n);
  if (!Number.isFinite(x)) return NaN;
  const factor = 10 ** digits;
  return Math.round(x * factor + Math.sign(x) * 1e-9) / factor;
}

export function formatTokens(n) {
  const x = Number(n);
  if (!Number.isFinite(x)) return '—';
  return Math.round(x).toLocaleString('en-US');
}

export function formatPercent(fraction, digits = 0) {
  const x = Number(fraction);
  if (!Number.isFinite(x)) return '—';
  const factor = 10 ** digits;
  const rounded = Math.round(x * 100 * factor + 1e-9) / factor;
  return `${rounded.toFixed(digits)}%`;
}

/**
 * Currency for hero readouts. Values under $10 keep two cents;
 * $10–$999.99 keep two cents; $1,000+ drop cents when whole dollars,
 * otherwise two cents with grouping.
 */
export function formatUsd(n, { digits, wholeOver } = {}) {
  const x = Number(n);
  if (!Number.isFinite(x)) return '—';
  const sign = x < 0 ? '-' : '';
  const a = Math.abs(x);
  if (a > 0 && a < 0.005 && (digits ?? 2) <= 2) {
    return `${sign}$0.00`;
  }
  const d = digits ?? (a >= (wholeOver ?? 1000) && Math.abs(a - Math.round(a)) < 5e-3 ? 0 : 2);
  const rounded = roundTo(a, d);
  return `${sign}$${rounded.toLocaleString('en-US', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  })}`;
}

/**
 * Per-call list price, always ASCII, never locale punctuation.
 * Values under $1 use four decimal places so $0.0442, $0.0143, and
 * $0.3156 stay unambiguous in the hero subtitle.
 */
export function formatPerCall(n) {
  const x = Number(n);
  if (!Number.isFinite(x)) return '—';
  const sign = x < 0 ? '-' : '';
  const a = Math.abs(x);
  const d = a < 1 ? 4 : 2;
  return `${sign}$${roundTo(a, d).toFixed(d)}`;
}

export function formatMultiplier(n, digits = 1) {
  const x = Number(n);
  if (!Number.isFinite(x)) return '—';
  return `${roundTo(x, digits).toFixed(digits)}×`;
}

export function visibleWhitespace(text) {
  return String(text)
    .replace(/\r\n/g, '↵')
    .replace(/\n/g, '↵')
    .replace(/\t/g, '⇥')
    .replace(/ /g, '·');
}
