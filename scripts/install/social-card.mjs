#!/usr/bin/env node
/**
 * The social card: the picture a shared link shows on X, Discord, Slack,
 * iMessage and Facebook, which draw no SVG. No new drawing: the stacked
 * wordmark (apps/web/public/logos/) on the site's ground, cut to the 1200 by
 * 630 PNG that Open Graph and `summary_large_image` ask for.
 *
 *     node scripts/install/social-card.mjs
 *
 * Needs Playwright with its Chromium (a cloud session has both). index.html
 * names the file by its absolute address on neverdieguy.com, since a card
 * at a relative address shows nothing.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const WORDMARK = join(ROOT, 'apps/web/public/logos/never-die-guy-stacked-tm-white.svg');
const OUT = join(ROOT, 'apps/web/public/social-card.png');

// The site's ground (tokens.colors.background.default), as scripts/install/icons.py has it.
const GROUND = '#0a0a0a';
const WIDTH = 1200;
const HEIGHT = 630;
// The wordmark's height on the card. X and iMessage crop a card's edges; this keeps clear of them.
const MARK = 360;

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('social-card.mjs needs Playwright and its Chromium');
  process.exit(1);
}

const svg = readFileSync(WORDMARK, 'utf8');
const html = `<!doctype html><html><body style="margin:0;width:${WIDTH}px;height:${HEIGHT}px;background:${GROUND};display:flex;align-items:center;justify-content:center">
<img alt="" style="height:${MARK}px" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.screenshot({ path: OUT, type: 'png' });
await browser.close();
console.log(`wrote ${relative(ROOT, OUT)} (${WIDTH} x ${HEIGHT})`);
