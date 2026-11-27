import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import { startServer } from './serve.mjs';

const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const outDir = new URL('../docs/screenshots/', import.meta.url);
await mkdir(outDir, { recursive: true });

const server = await startServer(0);
const port = server.address().port;
const base = `http://127.0.0.1:${port}/`;
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none', '--hide-scrollbars'],
});

async function shot(page, name) {
  const path = join(outDir.pathname, name);
  await page.screenshot({ path, type: 'png' });
  console.log('wrote', name);
}

const desk = await browser.newPage();
await desk.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
await desk.goto(base, { waitUntil: 'networkidle0' });
await desk.waitForSelector('[data-testid="workspace"].is-ready');
await new Promise((r) => setTimeout(r, 700));
await shot(desk, '01-hero-desktop.png');

await desk.evaluate(() => document.querySelector('#workspace')?.scrollIntoView({ block: 'start' }));
await new Promise((r) => setTimeout(r, 350));
await shot(desk, '02-workspace-desktop.png');

await desk.evaluate(() => document.querySelector('#token-lab')?.scrollIntoView({ block: 'start' }));
await new Promise((r) => setTimeout(r, 300));
await shot(desk, '03-tokens-desktop.png');

await desk.$eval('[data-testid="preset-overflow"]', (el) => {
  el.scrollIntoView({ block: 'center', behavior: 'instant' });
  el.click();
});
await desk.waitForFunction(() => document.querySelector('[data-testid="lab-heading"]')?.textContent.includes('Leaving'), { timeout: 30000 });
await new Promise((r) => setTimeout(r, 500));
await desk.evaluate(() => document.querySelector('#hero-board')?.scrollIntoView({ block: 'start' }));
await new Promise((r) => setTimeout(r, 300));
await shot(desk, '04-overflow-desktop.png');

await desk.$eval('[data-testid="sources-open"]', (el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); el.click(); });
await new Promise((r) => setTimeout(r, 350));
await shot(desk, '05-method-desktop.png');
await desk.$eval('[data-testid="sources-close"]', (el) => el.click());

const mob = await browser.newPage();
await mob.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await mob.goto(base, { waitUntil: 'networkidle0' });
await mob.waitForSelector('[data-testid="workspace"].is-ready');
await new Promise((r) => setTimeout(r, 500));
await shot(mob, '06-hero-mobile.png');

await browser.close();
await new Promise((r) => server.close(r));
const list = [
  '01-hero-desktop.png',
  '02-workspace-desktop.png',
  '03-tokens-desktop.png',
  '04-overflow-desktop.png',
  '05-method-desktop.png',
  '06-hero-mobile.png',
];
await writeFile(new URL('./INDEX.txt', outDir), `${list.join('\n')}\n`);
