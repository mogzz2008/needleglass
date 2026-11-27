import { evaluate, normalizeView, SLIDERS } from './core/evaluate.js';
import { MODELS, PRICING_AS_OF } from './core/models.js';
import { formatPercent, formatTokens, formatUsd, formatPerCall, clamp } from './core/format.js';
import { PRESETS } from './core/presets.js';
import { applyHash, decodeState, encodeState, exportReport, shareUrl } from './core/share.js';
import { ENCODING_SAMPLES } from './core/corpus.js';
import { tokenPieces } from './core/tokenize.js';
import { blip, chime, isMuted, loadMutePreference, setMuted, tick, warn, whoosh } from './audio.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatPricingAsOf(iso = PRICING_AS_OF) {
  const [y, m, d] = String(iso).split('-');
  return `${Number(d)} ${MONTHS_SHORT[Number(m) - 1]} ${y}`;
}


loadMutePreference();

let view = normalizeView(applyHash(location.hash, { presetId: 'bloated' }));
let result = evaluate(view);
const anim = new Map();
let sampleId = 'warranty';

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function displayedNumber(el) {
  const raw = String(el.textContent).replace(/[$,%×,]/g, '');
  const fromText = Number(raw);
  if (Number.isFinite(fromText)) return fromText;
  const fromData = Number(el.dataset.value);
  return Number.isFinite(fromData) ? fromData : 0;
}

function animateText(el, target, formatter, displayScale = 1, { immediate = false } = {}) {
  const next = Number(target);
  el.dataset.value = String(next);
  const key = el.id || el.getAttribute('data-testid') || el;
  if (!Number.isFinite(next)) {
    cancelAnimationFrame(anim.get(key) || 0);
    el.textContent = '—';
    return;
  }
  const prevDisplay = displayedNumber(el);
  const nextDisplay = next * displayScale;
  if (immediate || reducedMotion() || Math.abs(nextDisplay - prevDisplay) < 1e-9) {
    cancelAnimationFrame(anim.get(key) || 0);
    anim.delete(key);
    el.textContent = formatter(next);
    return;
  }
  cancelAnimationFrame(anim.get(key) || 0);
  const t0 = performance.now();
  const dur = 240;
  const frame = (t) => {
    const p = Math.min(1, (t - t0) / dur);
    const eased = 1 - (1 - p) ** 3;
    const value = prevDisplay + (nextDisplay - prevDisplay) * eased;
    el.textContent = formatter(displayScale === 1 ? value : value / displayScale);
    if (p < 1) anim.set(key, requestAnimationFrame(frame));
    else el.textContent = formatter(next);
  };
  anim.set(key, requestAnimationFrame(frame));
}

function paintMute() {
  const btn = $('#mute-toggle');
  const muted = isMuted();
  btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  btn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  btn.querySelector('.mute-label').textContent = muted ? 'Sound off' : 'Sound on';
}

function renderModels() {
  const row = $('[data-testid="model-row"]');
  row.replaceChildren(...MODELS.map((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `model-chip${m.id === view.modelId ? ' is-active' : ''}`;
    btn.dataset.testid = `model-${m.id}`;
    btn.dataset.model = m.id;
    const win = m.contextWindow >= 1_000_000
      ? `${(m.contextWindow / 1_000_000).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}M`
      : `${Math.round(m.contextWindow / 1000)}k`;
    btn.innerHTML = `${m.name}<small>$${m.inputPerMillion} / $${m.outputPerMillion} · ${win} window</small>`;
    return btn;
  }));
}

function renderPresets() {
  $$('.preset').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.preset === view.presetId);
  });
}

function renderSliders() {
  $('#slider-depth').value = String(view.depth);
  const packDepth = $('#slider-depth-pack');
  if (packDepth) packDepth.value = String(view.depth);
  $('#slider-chunks').value = String(view.chunks);
  $('#slider-completion').value = String(view.completion);
  $('#slider-volume').value = String(view.volume);
  $$('[data-testid="depth-readout"]').forEach((el) => {
    el.textContent = `${Math.round(view.depth)}%`;
  });
  $('[data-testid="chunks-readout"]').textContent = formatTokens(view.chunks);
  $('[data-testid="completion-readout"]').textContent = formatTokens(view.completion);
  $('[data-testid="volume-readout"]').textContent = formatTokens(view.volume);
  const trim = $('#trim-toggle');
  trim.classList.toggle('is-on', view.trimmed);
  trim.textContent = view.trimmed ? 'Overlapping chunks trimmed' : 'Trim overlapping chunks';
  trim.setAttribute('aria-pressed', view.trimmed ? 'true' : 'false');
}

function renderHero({ immediateFind = false } = {}) {
  const { pack, find, price, fill, fillClamped, model } = result;
  const deg = fillClamped * 360;
  const ringColor = pack.needleKept ? 'var(--aqua)' : 'var(--coral)';
  $('#hero-ring').style.background = `conic-gradient(${ringColor} 0 ${deg}deg, rgba(243, 238, 227, 0.08) 0 360deg)`;

  animateText($('#hero-tokens'), pack.inputTokens, (v) => formatTokens(v));
  animateText($('#hero-cost'), price.volumeUsd, (v) => formatUsd(v));
  animateText($('#hero-fill'), fill, (v) => formatPercent(v, 1), 100);
  animateText($('#hero-find'), find.score, (v) => formatPercent(v, 0), 100, { immediate: immediateFind });

  $('[data-testid="hero-tokens-sub"]').textContent = `${model.name} · ${formatTokens(pack.cap)} token input cap`;
  $('[data-testid="hero-cost-kicker"]').textContent = `Cost for ${formatTokens(view.volume)} calls`;
  const costSub = $('[data-testid="hero-cost-sub"]');
  if (price.longContext) {
    costSub.textContent = `long-context rate on ${model.name}`;
  } else {
    const amount = formatPerCall(price.totalUsd);
    costSub.replaceChildren();
    const amt = document.createElement('span');
    amt.className = 'per-call';
    amt.dataset.testid = 'hero-per-call';
    amt.textContent = amount;
    costSub.append(amt, ' per call at list price');
  }
  $('[data-testid="hero-find-sub"]').textContent = find.reason === 'truncated'
    ? 'needle dropped to fit the window'
    : `depth ${Math.round(view.depth)}% · Liu et al. 2023 prior`;

  const status = $('[data-testid="needle-status"]');
  status.textContent = pack.needleKept ? 'Needle kept' : 'Needle dropped';
  status.classList.toggle('is-bad', !pack.needleKept);
  $('[data-testid="lab-heading"]').textContent = pack.needleKept ? 'Lost in the middle' : 'Leaving the window';
  $('[data-testid="hero-footnote"]').textContent = pack.needleKept
    ? `Same pack, same cost: findability is ${formatPercent(find.score, 0)} at this depth. Prices as of ${formatPricingAsOf()}.`
    : `${formatTokens(pack.droppedFromFront)} early chunk${pack.droppedFromFront === 1 ? '' : 's'} dropped so the pack would fit ${model.name}.`;
}

function renderCurve({ moveDotOnly = false } = {}) {
  const svg = $('#find-curve');
  const { curve, pack, find } = result;
  const w = 320;
  const h = 120;
  const pad = { l: 18, r: 10, t: 10, b: 22 };
  const x = (p) => pad.l + p * (w - pad.l - pad.r);
  const y = (s) => pad.t + (1 - s) * (h - pad.t - pad.b);
  const d = curve.map((pt, i) => `${i === 0 ? 'M' : 'L'}${x(pt.relPos).toFixed(1)},${y(pt.score).toFixed(1)}`).join(' ');
  const rel = pack.needleKept ? clamp(pack.needleRelPos ?? 0.5, 0, 1) : 0;
  const nx = x(rel);
  const ny = y(pack.needleKept ? find.score : 0);
  if (moveDotOnly) {
    const dot = svg.querySelector('.needle-dot');
    if (dot) {
      dot.setAttribute('cx', nx.toFixed(1));
      dot.setAttribute('cy', ny.toFixed(1));
      return;
    }
  }
  svg.innerHTML = `
    <line x1="${pad.l}" y1="${y(0)}" x2="${w - pad.r}" y2="${y(0)}" stroke="rgba(186,214,255,0.2)" />
    <line x1="${pad.l}" y1="${y(1)}" x2="${pad.l}" y2="${y(0)}" stroke="rgba(186,214,255,0.2)" />
    <path d="${d}" fill="none" stroke="#ffb020" stroke-width="2.4" stroke-linejoin="round"/>
    <circle class="needle-dot" cx="${nx}" cy="${ny}" r="5.5" fill="#ffb020" stroke="#07090f" stroke-width="2"/>
    <text x="${pad.l}" y="${h - 4}" fill="#93a0b5" font-size="9">start</text>
    <text x="${w - 28}" y="${h - 4}" fill="#93a0b5" font-size="9">end</text>
  `;
}

function renderMap() {
  const map = $('#window-map');
  const { pack } = result;
  const weight = (n) => Math.max(n, 0);
  // Approximate visual shares from chunk token estimates vs input tokens.
  const sysShare = 8;
  const qShare = 10;
  const segs = [];
  segs.push({ cls: 'sys', flex: sysShare, title: 'System prompt' });
  for (const chunk of pack.chunks) {
    segs.push({
      cls: chunk.isNeedle ? 'needle' : 'chunk',
      flex: Math.max(6, Math.round((chunk.text.length / Math.max(pack.userText.length, 1)) * 100)),
      title: chunk.title,
    });
  }
  segs.push({ cls: 'question', flex: qShare, title: 'Question' });
  if (pack.droppedFromFront > 0) {
    segs.push({ cls: 'dropped', flex: Math.min(30, pack.droppedFromFront * 2), title: `${pack.droppedFromFront} chunks dropped` });
  }
  map.replaceChildren(...segs.map((s) => {
    const el = document.createElement('span');
    el.className = `seg ${s.cls}`;
    el.style.flex = `${weight(s.flex)} 1 0`;
    el.title = s.title;
    return el;
  }));
  $('[data-testid="map-hint"]').textContent = pack.fits
    ? `${formatTokens(pack.chunks.length)} kept passages, including the warranty needle, plus the question.`
    : `This pack still overruns the cap after dropping ${formatTokens(pack.droppedFromFront)} passages.`;
}

function renderSamples() {
  const row = $('[data-testid="sample-row"]');
  row.replaceChildren(...ENCODING_SAMPLES.map((s) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sample-chip${s.id === sampleId ? ' is-active' : ''}`;
    btn.dataset.sample = s.id;
    btn.dataset.testid = `sample-${s.id}`;
    btn.textContent = s.id === 'warranty' ? 'English warranty' : s.id === 'japanese' ? 'Japanese warranty' : s.id === 'longword' ? 'Long English word' : s.id === 'emoji' ? 'Emoji sentence' : 'Code';
    return btn;
  }));
}

function renderEncoding() {
  const sample = ENCODING_SAMPLES.find((s) => s.id === sampleId) || ENCODING_SAMPLES[0];
  const box = $('[data-testid="encoding-compare"]');
  const cols = ['o200k_base', 'cl100k_base'].map((enc) => {
    const pieces = tokenPieces(sample.text, enc);
    const chips = pieces.map((p) => {
      const span = document.createElement('span');
      span.className = 'chip';
      span.textContent = p.text.replace(/ /g, '·').replace(/\n/g, '↵') || '∅';
      return span.outerHTML;
    }).join('');
    return `<div class="compare-col"><h3>${enc} · <span class="count" data-testid="count-${enc}">${pieces.length} tokens</span></h3><div class="chips">${chips}</div></div>`;
  });
  box.innerHTML = cols.join('');
}

function renderClaims() {
  const box = $('[data-testid="claims"]');
  box.replaceChildren(...result.support.claims.map((c, i) => {
    const art = document.createElement('article');
    art.className = `claim ${c.label}`;
    art.dataset.testid = `claim-${i}`;
    art.innerHTML = `<b>${c.label} · ${formatPercent(c.score, 0)}</b><p></p>`;
    art.querySelector('p').textContent = c.text;
    return art;
  }));
}

function syncHash() {
  const hash = encodeState(view);
  if (location.hash.replace(/^#/, '') !== hash) history.replaceState(null, '', `#${hash}`);
}

let hashTimer = 0;
function queueHash() {
  clearTimeout(hashTimer);
  hashTimer = setTimeout(syncHash, 120);
}

function render({ live = false, immediateFind = false } = {}) {
  result = evaluate(view, live ? { lite: true, previous: result } : {});
  renderSliders();
  renderHero({ immediateFind: live || immediateFind });
  renderCurve({ moveDotOnly: live });
  renderMap();
  if (!live) {
    renderPresets();
    renderModels();
    renderSamples();
    renderEncoding();
    renderClaims();
    syncHash();
  } else {
    queueHash();
  }
  $('[data-testid="workspace"]').classList.add('is-ready');
}

function applyView(partial, { sound, live = false, immediateFind = false } = {}) {
  view = normalizeView({ ...view, ...partial });
  render({ live, immediateFind: live || immediateFind });
  if (sound === 'whoosh') whoosh();
  else if (sound === 'warn') warn();
  else if (sound === 'chime') chime();
  else if (sound === 'blip') blip();
  else if (sound === 'tick') tick();
}

function bind() {
  paintMute();
  $('#mute-toggle').addEventListener('click', () => {
    setMuted(!isMuted());
    paintMute();
  });
  $$('.preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PRESETS.find((p) => p.id === btn.dataset.preset);
      sampleId = preset?.lang === 'ja' ? 'japanese' : 'warranty';
      applyView({
        presetId: btn.dataset.preset,
        modelId: preset.modelId,
        depth: preset.depth,
        chunks: preset.chunks,
        completion: preset.completion,
        volume: preset.volume,
        trimmed: false,
        answer: preset.answer,
      }, { sound: btn.dataset.preset === 'overflow' ? 'warn' : 'whoosh' });
    });
  });
  $('[data-testid="model-row"]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-model]');
    if (!btn) return;
    applyView({ modelId: btn.dataset.model }, { sound: 'blip' });
  });
  const bindSlider = (id, key) => {
    const el = $(id);
    if (!el) return;
    el.min = String(SLIDERS[key].min);
    el.max = String(SLIDERS[key].max);
    el.step = String(SLIDERS[key].step);
    el.addEventListener('input', () => {
      applyView({ [key]: Number(el.value) }, { live: true, immediateFind: key === 'depth' });
    });
    el.addEventListener('change', () => {
      applyView({ [key]: Number(el.value) }, { sound: 'tick' });
    });
  };
  bindSlider('#slider-depth', 'depth');
  bindSlider('#slider-depth-pack', 'depth');
  bindSlider('#slider-chunks', 'chunks');
  bindSlider('#slider-completion', 'completion');
  bindSlider('#slider-volume', 'volume');
  $('#trim-toggle').addEventListener('click', () => {
    applyView({ trimmed: !view.trimmed }, { sound: 'chime' });
  });
  $('[data-testid="sample-row"]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sample]');
    if (!btn) return;
    sampleId = btn.dataset.sample;
    renderSamples();
    renderEncoding();
    tick();
  });
  $('#share-btn').addEventListener('click', async () => {
    const url = shareUrl(view);
    try {
      await navigator.clipboard.writeText(url);
      $('#share-btn').textContent = 'Link copied';
      chime();
      setTimeout(() => { $('#share-btn').textContent = 'Copy share link'; }, 1600);
    } catch {
      $('#share-btn').textContent = 'Copy failed';
    }
  });
  $('#export-btn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(exportReport(result), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'needleglass-report.json';
    a.click();
    URL.revokeObjectURL(a.href);
    chime();
  });
  const dlg = $('#sources');
  $('#sources-open').addEventListener('click', () => dlg.showModal());
  $('#sources-close').addEventListener('click', () => dlg.close());
  window.addEventListener('hashchange', () => {
    const incoming = decodeState(location.hash);
    if (!incoming) return;
    view = normalizeView({ ...view, ...incoming });
    render();
  });
}

// Expose a hook used by the demo recorder and E2E without leaking internals into the UI.
window.__needleglass = {
  evaluate: () => result,
  set(partial) { applyView(partial); },
};

bind();
paintMute();
render();
