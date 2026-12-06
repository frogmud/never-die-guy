#!/usr/bin/env node
/**
 * The logo files neverdie.design shows and offers for download, in
 * apps/bones/public/logos/: the wordmark stacked and horizontal, the skull and
 * the HERO CORP lockup, each in white, black and the brand red.
 *
 * Nothing is drawn here. Each file is one the apps already ship, copied with
 * its fill replaced, so the site's logos cannot drift from the apps'. The red
 * is `colors.primary` of the tokens package, read from its source.
 *
 *   node scripts/bones/logos.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(repo, 'apps/bones/public/logos');

const tokens = fs.readFileSync(path.join(repo, 'packages/tokens/src/index.ts'), 'utf8');
const red = tokens.match(/\bprimary: '(#[0-9a-fA-F]{6})'/)?.[1];
if (!red) throw new Error('no colors.primary in packages/tokens/src/index.ts');

const COLOURS = { white: '#FFFFFF', black: '#000000', red };

/** name on the site -> the shipped file it is cut from. All four are white on transparent. */
const SOURCES = {
  'wordmark-stacked': 'apps/web/public/logos/never-die-guy-stacked-tm-white.svg',
  'wordmark-horizontal': 'apps/web/public/logos/never-die-guy-horizontal-tm-white.svg',
  skull: 'apps/web/public/logos/ndg-skull-dome.svg',
  'hero-corp-lockup': 'apps/hero-corp/public/logos/hero-corp-tagline-centered-white-v001.svg',
};

const WHITE = /fill="(?:#FFFFFF|#ffffff|white)"/g;

for (const [name, source] of Object.entries(SOURCES)) {
  const svg = fs.readFileSync(path.join(repo, source), 'utf8');
  const found = svg.match(WHITE)?.length ?? 0;
  if (!found) throw new Error(`${source} has no white fill to replace`);
  for (const [colour, hex] of Object.entries(COLOURS)) {
    const file = `${name}-${colour}.svg`;
    fs.writeFileSync(path.join(out, file), svg.replace(WHITE, `fill="${hex}"`));
    console.log(`${file}  ${found} fill(s) as ${hex}`);
  }
}
