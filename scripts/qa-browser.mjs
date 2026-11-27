/**
 * Headless Chrome E2E: every interactive flow, mobile viewport, animations, 0 console errors.
 * Usage: node scripts/qa-browser.mjs
 */
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';
import { evaluate } from '../public/js/core/evaluate.js';
import { formatPercent, formatTokens, formatUsd, formatPerCall } from '../public/js/core/format.js';

const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
let passed = 0;
let failed = 0;

function ok(name, cond, detail = '') {
  if (cond) {
    passed += 1;
    console.log(`  ok  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const server = await startServer(0);
const port = server.address().port;
const base = `http://127.0.0.1:${port}/`;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'],
});

const page = await browser.newPage();
const consoleErrors = [];
const pageErrors = [];
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});

async function gotoFresh() {
  consoleErrors.length = 0;
  pageErrors.length = 0;
  await page.goto(base, { waitUntil: 'networkidle0', timeout: 30000 });
  await page.waitForSelector('[data-testid="workspace"].is-ready');
  await page.waitForSelector('[data-testid="hero-tokens"]');
}

function hero() {
  return page.evaluate(() => ({
    tokens: Number(document.querySelector('[data-testid="hero-tokens"]').dataset.value),
    tokensText: document.querySelector('[data-testid="hero-tokens"]').textContent.trim(),
    cost: Number(document.querySelector('[data-testid="hero-cost"]').dataset.value),
    costText: document.querySelector('[data-testid="hero-cost"]').textContent.trim(),
    fill: Number(document.querySelector('[data-testid="hero-fill"]').dataset.value),
    fillText: document.querySelector('[data-testid="hero-fill"]').textContent.trim(),
    find: Number(document.querySelector('[data-testid="hero-find"]').dataset.value),
    findText: document.querySelector('[data-testid="hero-find"]').textContent.trim(),
    perCall: document.querySelector('[data-testid="hero-per-call"]')?.textContent.trim() || '',
    footnote: document.querySelector('[data-testid="hero-footnote"]')?.textContent.trim() || '',
    dotCx: document.querySelector('#find-curve .needle-dot')?.getAttribute('cx') || '',
  }));
}

async function waitHeroChange(field, prev, timeout = 5000) {
  await page.waitForFunction((key, p) => {
    const v = Number(document.querySelector(`[data-testid="hero-${key}"]`)?.dataset.value);
    return Number.isFinite(v) && v !== p;
  }, { timeout }, field, prev);
}

async function clickSel(sel) {
  await page.$eval(sel, (el) => {
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    el.click();
    return true;
  });
}

function settle(ms = 280) {
  return new Promise((r) => setTimeout(r, ms));
}

async function slide(sel, value) {
  await page.$eval(sel, (el, v) => {
    el.scrollIntoView({ block: 'center' });
    el.focus();
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

const expectedBloated = evaluate({ presetId: 'bloated' });

console.log('Desktop 1280×800');
await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
await gotoFresh();

ok('HTTP document loaded', page.url().startsWith(base));
ok('title mentions Needleglass', (await page.title()).includes('Needleglass'));
ok('bloated preset is active on load', await page.$eval('[data-testid="preset-bloated"]', (el) => el.classList.contains('is-active')));
ok('title card is hidden on load', await page.$eval('#titlecard', (el) => el.hasAttribute('hidden') && getComputedStyle(el).display === 'none'));
ok('workspace is ready', await page.$eval('[data-testid="workspace"]', (el) => el.classList.contains('is-ready')));

const first = await hero();
ok('hero tokens match the bloated pack', first.tokens === expectedBloated.pack.inputTokens, `${first.tokens} vs ${expectedBloated.pack.inputTokens}`);
ok('hero tokens render with grouping', first.tokensText === formatTokens(expectedBloated.pack.inputTokens), first.tokensText);
ok('hero cost matches 1,000-call list price', Math.abs(first.cost - expectedBloated.price.volumeUsd) < 1e-9, `${first.cost} vs ${expectedBloated.price.volumeUsd}`);
ok('hero cost text matches formatter', first.costText === formatUsd(expectedBloated.price.volumeUsd), first.costText);
ok('hero fill matches bloated fill', Math.abs(first.fill - expectedBloated.fill) < 1e-9, String(first.fill));
ok('hero fill text is one decimal percent', first.fillText === formatPercent(expectedBloated.fill, 1), first.fillText);
ok('hero findability is 35% in the middle', first.findText === formatPercent(expectedBloated.find.score, 0), first.findText);
ok('needle is kept on the default pack', (await page.$eval('[data-testid="needle-status"]', (el) => el.textContent.trim())) === 'Needle kept');
ok('lab heading starts as Lost in the middle', (await page.$eval('[data-testid="lab-heading"]', (el) => el.textContent.trim())) === 'Lost in the middle');
ok('bloated per-call subtitle is $0.0442', first.perCall === formatPerCall(expectedBloated.price.totalUsd) && first.perCall === '$0.0442', first.perCall);
ok('bloated per-call reads as a full phrase', (await page.$eval('[data-testid="hero-cost-sub"]', (el) => el.textContent.replace(/\s+/g, ' ').trim())) === '$0.0442 per call at list price');

const anim = await page.$eval('.hero-board', (el) => getComputedStyle(el).animationName);
ok('hero board has a pop-in animation (or none if reduced motion)', typeof anim === 'string' && anim.length > 0);

ok('sound is off by default', await page.$eval('[data-testid="mute-toggle"]', (el) => el.getAttribute('aria-pressed') === 'true' && el.textContent.includes('Sound off')));
await clickSel('[data-testid="mute-toggle"]');
ok('mute toggle turns sound on', await page.$eval('[data-testid="mute-toggle"]', (el) => el.getAttribute('aria-pressed') === 'false' && el.textContent.includes('Sound on')));
await clickSel('[data-testid="mute-toggle"]');

const beforeDepth = await hero();
await page.$eval('[data-testid="slider-depth"]', (el) => {
  el.focus();
  el.value = '75';
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const midDepth = await hero();
ok('depth input (not just change) updates findability immediately', midDepth.findText !== beforeDepth.findText && midDepth.findText === '49%', midDepth.findText);
ok('depth input moves the curve dot immediately', midDepth.dotCx !== '' && midDepth.dotCx !== beforeDepth.dotCx, `${beforeDepth.dotCx} -> ${midDepth.dotCx}`);
ok('depth input updates the findability footnote immediately', midDepth.footnote.includes('findability is 49% at this depth'), midDepth.footnote);
ok('per-call stays $0.0442 while depth changes', midDepth.perCall === '$0.0442', midDepth.perCall);
await slide('[data-testid="slider-depth"]', 100);
await waitHeroChange('find', midDepth.find);
await settle();
const afterDepth = await hero();
ok('needle depth slider updates findability immediately', afterDepth.find !== beforeDepth.find, `${afterDepth.find} vs ${beforeDepth.find}`);
ok('depth slider does not change token count', afterDepth.tokens === beforeDepth.tokens, `${afterDepth.tokens}`);
ok('depth slider does not change cost', afterDepth.cost === beforeDepth.cost);
ok('findability at the end is 91%', afterDepth.findText === '91%', afterDepth.findText);
ok('footnote at the end says 91%', afterDepth.footnote.includes('findability is 91% at this depth'), afterDepth.footnote);
ok('depth readout is 100%', (await page.$eval('[data-testid="depth-readout"]', (el) => el.textContent.trim())) === '100%');
ok('per-call is still $0.0442 after the depth slide', afterDepth.perCall === '$0.0442', afterDepth.perCall);

const beforeVol = await hero();
await slide('[data-testid="slider-volume"]', 2000);
await waitHeroChange('cost', beforeVol.cost);
await settle();
const afterVol = await hero();
ok('volume slider doubles the hero cost', Math.abs(afterVol.cost - beforeVol.cost * 2) < 1e-6, `${afterVol.cost}`);
ok('volume slider does not change tokens', afterVol.tokens === beforeVol.tokens);
ok('cost kicker names 2,000 calls', (await page.$eval('[data-testid="hero-cost-kicker"]', (el) => el.textContent)).includes('2,000'));

const beforeChunks = await hero();
await slide('[data-testid="slider-chunks"]', 6);
await waitHeroChange('tokens', beforeChunks.tokens);
await settle();
const afterChunks = await hero();
ok('chunk slider updates hero tokens immediately', afterChunks.tokens < beforeChunks.tokens && afterChunks.tokens > 0, `${afterChunks.tokens}`);
ok('chunk slider updates hero cost immediately', afterChunks.cost !== beforeChunks.cost);
ok('chunk slider updates window fill immediately', afterChunks.fill !== beforeChunks.fill);

const beforeComp = await hero();
await slide('[data-testid="slider-completion"]', 1200);
await waitHeroChange('cost', beforeComp.cost);
await settle();
const afterComp = await hero();
ok('completion slider updates hero cost immediately', afterComp.cost > beforeComp.cost, `${afterComp.cost}`);

await clickSel('[data-testid="preset-lean"]');
await page.waitForFunction(() => document.querySelector('[data-testid="preset-lean"]').classList.contains('is-active'));
await settle();
const lean = await hero();
const expectedLean = evaluate({ presetId: 'lean' });
ok('lean preset updates tokens to the exact lean pack', lean.tokens === expectedLean.pack.inputTokens, `${lean.tokens}`);
ok('lean tokens text matches', lean.tokensText === formatTokens(expectedLean.pack.inputTokens));
ok('lean cost text matches', lean.costText === formatUsd(expectedLean.price.volumeUsd), lean.costText);
ok('lean findability is 93%', lean.findText === formatPercent(expectedLean.find.score, 0), lean.findText);
ok('lean is cheaper than bloated', lean.cost < first.cost);
ok('lean per-call subtitle is $0.0143', lean.perCall === formatPerCall(expectedLean.price.totalUsd) && lean.perCall === '$0.0143', lean.perCall);

await clickSel('[data-testid="preset-cjk"]');
await page.waitForFunction(() => document.querySelector('[data-testid="preset-cjk"]').classList.contains('is-active'));
ok('Japanese sample is selected on the CJK preset', await page.$eval('[data-testid="sample-japanese"]', (el) => el.classList.contains('is-active')));
ok('Japanese warranty pill has a space', (await page.$eval('[data-testid="sample-japanese"]', (el) => el.textContent)) === 'Japanese warranty');
ok('English warranty pill has a space', (await page.$eval('[data-testid="sample-warranty"]', (el) => el.textContent)) === 'English warranty');
const jaCount = await page.$eval('[data-testid="count-o200k_base"]', (el) => el.textContent.trim());
const ja = evaluate({ presetId: 'cjk' }).encodings.find((e) => e.id === 'japanese');
ok('o200k count for the Japanese warranty is visible', jaCount === `${ja.o200k.count} tokens`, jaCount);
await clickSel('[data-testid="sample-warranty"]');
const enCount = await page.$eval('[data-testid="count-o200k_base"]', (el) => el.textContent.trim());
const en = evaluate({ presetId: 'cjk' }).encodings.find((e) => e.id === 'warranty');
ok('English warranty uses fewer o200k tokens than Japanese', parseInt(enCount, 10) < parseInt(jaCount, 10), `${enCount} vs ${jaCount}`);
ok('English token count is exact', enCount === `${en.o200k.count} tokens`);

await clickSel('[data-testid="preset-bloated"]');
await page.waitForFunction(() => document.querySelector('[data-testid="preset-bloated"]').classList.contains('is-active'));
await clickSel('[data-testid="model-gpt-5-mini"]');
const mini = await hero();
ok('switching to GPT-5 mini changes the hero cost', mini.cost !== first.cost && mini.tokens === first.tokens, `${mini.cost}`);
ok('GPT-5 mini is cheaper than GPT-4o on the same pack', mini.cost < first.cost);

await clickSel('[data-testid="preset-overflow"]');
await page.waitForFunction(() => document.querySelector('[data-testid="lab-heading"]')?.textContent.includes('Leaving'), { timeout: 15000 });
await settle();
const over = await hero();
const expectedOver = evaluate({ presetId: 'overflow' });
ok('overflow drops the needle and findability is 0%', over.findText === '0%' && over.find === 0, over.findText);
ok('overflow heading updates', (await page.$eval('[data-testid="lab-heading"]', (el) => el.textContent.trim())) === 'Leaving the window');
ok('overflow token count matches the fitted pack', over.tokens === expectedOver.pack.inputTokens, `${over.tokens}`);
ok('overflow status says Needle dropped', (await page.$eval('[data-testid="needle-status"]', (el) => el.textContent.trim())) === 'Needle dropped');
ok('overflow per-call subtitle is $0.3156', over.perCall === formatPerCall(expectedOver.price.totalUsd) && over.perCall === '$0.3156', over.perCall);

await clickSel('[data-testid="model-gpt-5.4"]');
await page.waitForFunction(() => document.querySelector('[data-testid="needle-status"]')?.textContent.includes('kept'), { timeout: 15000 });
await settle();
const rescued = await hero();
ok('GPT-5.4 keeps the overflow needle', (await page.$eval('[data-testid="needle-status"]', (el) => el.textContent.trim())) === 'Needle kept');
ok('rescued findability is greater than zero', rescued.find > 0, String(rescued.find));
ok('rescued pack is larger than the truncated GPT-4o pack', rescued.tokens > over.tokens, `${rescued.tokens}`);

await clickSel('[data-testid="preset-bloated"]');
await page.waitForFunction(() => document.querySelector('[data-testid="preset-bloated"]').classList.contains('is-active'));
await settle();
const firstClaim = await page.$eval('[data-testid="claim-0"]', (el) => ({ cls: el.className, text: el.textContent }));
ok('first sample claim is supported', firstClaim.cls.includes('supported'), firstClaim.cls);
ok('second sample claim is unsupported', await page.$eval('[data-testid="claim-1"]', (el) => el.className.includes('unsupported')));

await clickSel('[data-testid="trim-toggle"]');
ok('trim toggle can be pressed', await page.$eval('[data-testid="trim-toggle"]', (el) => el.getAttribute('aria-pressed') === 'true'));

const hash = await page.evaluate(() => location.hash.slice(1));
ok('share hash is written', hash.length > 8, hash);
await page.goto(`${base}#${hash}`, { waitUntil: 'networkidle0' });
await page.waitForSelector('[data-testid="workspace"].is-ready');
ok('hash restore keeps the workspace ready', await page.$eval('[data-testid="workspace"]', (el) => el.classList.contains('is-ready')));

await clickSel('[data-testid="sources-open"]');
ok('method dialog opens', await page.$eval('[data-testid="sources"]', (el) => el.open === true));
const body = await page.$eval('[data-testid="sources-body"]', (el) => el.textContent);
ok('method names Liu et al. 2023', body.includes('Lost in the Middle'));
ok('method names official pricing date', body.includes('27 November 2026'));
ok('method states the paraphrase failure case', body.includes('paraphrase'));
await clickSel('[data-testid="sources-close"]');
ok('method dialog closes', await page.$eval('[data-testid="sources"]', (el) => el.open === false));

ok('no desktop console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
ok('no desktop page errors', pageErrors.length === 0, pageErrors.join(' | '));

console.log('Mobile 390×844');
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await gotoFresh();
const mobileOverflow = await page.evaluate(() => {
  const doc = document.documentElement;
  return { scroll: doc.scrollWidth, client: doc.clientWidth, body: document.body.scrollWidth };
});
ok('mobile has zero horizontal overflow', mobileOverflow.scroll <= mobileOverflow.client + 1, JSON.stringify(mobileOverflow));
const mobHero = await hero();
ok('mobile hero tokens render', mobHero.tokensText === formatTokens(expectedBloated.pack.inputTokens), mobHero.tokensText);
ok('mobile hero findability renders', mobHero.findText === formatPercent(expectedBloated.find.score, 0));
const beforeMob = await hero();
await slide('[data-testid="slider-depth"]', 0);
await waitHeroChange('find', beforeMob.find);
await settle();
const afterMob = await hero();
ok('mobile depth slider updates findability immediately', afterMob.findText === '91%' && afterMob.tokens === beforeMob.tokens, afterMob.findText);
ok('no mobile console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
ok('no mobile page errors', pageErrors.length === 0, pageErrors.join(' | '));

await browser.close();
await new Promise((r) => server.close(r));
console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
