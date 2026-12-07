/**
 * The site holds together, and holds to the Figma file.
 *
 * Inside the repository: every component @neverdieguy/ui exports has an
 * entry, a page and a preview; every piece drawn in the app has its pictures
 * and its code where the page says; every page has a route, a title and a
 * place in the sitemap; every drawing and logo shown is a copy of one the
 * apps ship.
 *
 * Against Figma: figma-index.json is a snapshot of the BONES file, and the
 * registry must carry the same rows in the same groups and order, name the
 * same component sets, and agree with the tokens package on every variable
 * that has a token.
 *
 * The app's .tsx files are read as text, not imported, because this suite
 * runs before the packages are built.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tokens } from '../../../../packages/tokens/src/index.ts';
import { ART } from './art.ts';
import figma from './figma-index.json' with { type: 'json' };
import { LOGO_COLOURS, LOGO_MARKS, logoSrc } from './logos.ts';
import { COMPONENTS, COMPONENT_GROUPS, FIGMA_ONLY, NAV, ORIGIN, PATHS, PATTERNS, REGISTRY, canonicalFor, titleFor } from './nav.ts';
import { PATTERN_DETAILS } from './patterns.ts';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const at = (file: string) => path.join(repo, file);
const read = (file: string) => readFileSync(at(file), 'utf8');
const inPublic = (src: string) => `apps/bones/public${src}`;

/** BaseCard -> base-card: a ui module's file name as the registry spells its slug. */
const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** The modules index.ts re-exports components from, one per component. */
const modules = [...read('packages/ui/src/index.ts').matchAll(/^export \{[^}]+\} from '\.\/(\w+)';$/gm)].map((m) => m[1]);

/** The keys of an object literal whose entries sit at the given indent. */
const keys = (source: string, indent: string) =>
  [...source.matchAll(new RegExp(`^${indent}'?([a-z][a-z-]*)'?: `, 'gm'))].map((m) => m[1]);

const docs = keys(read('apps/bones/src/site/pages/components/docs.ts'), '  ');
const previewsSource = read('apps/bones/src/site/pages/components/previews.tsx');
const previews = keys(previewsSource.slice(previewsSource.indexOf('export const PREVIEWS')), '  ');
const sorted = (list: string[]) => [...list].sort();

// ------------------------------------------------------------ the package

test('the ui package exports components, and the parse found them', () => {
  assert.ok(modules.length >= 28, `index.ts yielded ${modules.length} modules`);
});

test('every ui component has a registry entry, a page and a preview, and nothing else claims one', () => {
  const slugs = COMPONENTS.map((c) => c.slug);
  assert.deepEqual(sorted(slugs), sorted(modules.map(kebab)));
  assert.deepEqual(sorted(docs), sorted(slugs));
  assert.deepEqual(sorted(previews), sorted(slugs));
});

test('slugs and Figma nodes are each used once', () => {
  const slugs = REGISTRY.map((c) => c.slug);
  const nodes = REGISTRY.map((c) => c.node);
  assert.equal(new Set(slugs).size, slugs.length, 'a slug repeats');
  assert.equal(new Set(nodes).size, nodes.length, 'a Figma node repeats');
});

test('a package entry names the Figma node its Code Connect mapping connects', () => {
  for (const name of modules) {
    const entry = COMPONENTS.find((c) => c.slug === kebab(name));
    assert.ok(entry, `${name} has no entry`);
    const mapping = read(`packages/ui/src/${name}.figma.tsx`);
    assert.ok(mapping.includes(`node-id=${entry.node.replace(':', '-')}`), `${name}: the registry says ${entry.node}, ${name}.figma.tsx connects another node`);
  }
});

// ------------------------------------------------- the pieces drawn in the app

/** A PNG's width and height, from its header. */
function pngSize(file: string) {
  const bytes = readFileSync(at(file));
  assert.equal(bytes.toString('latin1', 1, 4), 'PNG', `${file} is not a PNG`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/** Dialog and Tooltip are raw MUI in the app, with no Code Connect mapping (docs/ds/reconciliation.md). */
const UNMAPPED = ['dialog', 'tooltip'];

test('every piece drawn in the app has its pictures, at the size declared, and its code where the page says', () => {
  assert.deepEqual(sorted(Object.keys(PATTERN_DETAILS)), sorted(PATTERNS.map((p) => p.slug)));
  for (const [slug, detail] of Object.entries(PATTERN_DETAILS)) {
    assert.ok(detail.pictures.length > 0, `${slug} has no picture`);
    for (const p of detail.pictures) {
      assert.ok(existsSync(at(inPublic(p.src))), `${slug}: ${p.src} is missing`);
      assert.deepEqual(pngSize(inPublic(p.src)), { width: p.width, height: p.height }, `${slug}: ${p.src} is not the size declared`);
      assert.ok(p.alt.length > 20, `${slug}: ${p.src} needs a description`);
    }
    for (const c of detail.code) {
      assert.ok(existsSync(at(c.file)), `${slug}: ${c.file} is gone`);
      assert.ok(read(c.file).includes(c.name), `${slug}: ${c.file} no longer names ${c.name}`);
    }
  }
});

test('an app entry names a Figma node the app maps by Code Connect', () => {
  const walk = (dir: string): string[] => readdirSync(at(dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.figma.tsx') ? [`${dir}/${e.name}`] : []));
  const mapped = walk('apps/web/src').map(read).join('\n');
  for (const p of PATTERNS) {
    if (UNMAPPED.includes(p.slug)) continue;
    assert.ok(mapped.includes(`node-id=${p.node.replace(':', '-')}`), `${p.name}: no mapping in apps/web connects ${p.node}`);
  }
});

// ------------------------------------------------------------- the pages

test('every page of the sidebar has a route, its own title and its own address', () => {
  const app = read('apps/bones/src/App.tsx');
  assert.equal(new Set(PATHS).size, PATHS.length, 'a path repeats');
  for (const p of PATHS) {
    assert.ok(!p.includes('#'), `${p} is an anchor, not a page`);
    const slug = p.startsWith('/components/') ? p.slice('/components/'.length) : null;
    assert.ok(slug ? REGISTRY.some((c) => c.slug === slug) : app.includes(`path="${p}"`), `${p} has no route`);
    assert.equal(titleFor(p) === 'BONES', p === '/', `${p} is titled ${titleFor(p)}`);
  }
  const titles = PATHS.map(titleFor);
  assert.equal(new Set(titles).size, titles.length, 'two pages share a title');
  // Plain words, no separator (the creator's word, December 6, 2026), and the site named once.
  for (const title of titles) {
    assert.doesNotMatch(title, /[\u00b7\u2022|\u2013\u2014]|\s-\s/, `${JSON.stringify(title)} carries a separator`);
    assert.equal(title.split('BONES').length, 2, `${JSON.stringify(title)} does not name BONES once`);
  }
});

test('a trailing slash is the same page', () => {
  assert.equal(titleFor('/components/button/'), 'Button in BONES');
  assert.equal(titleFor('/components'), 'Components in BONES');
  assert.equal(titleFor('/using-bones/'), 'Using BONES');
  assert.equal(titleFor('/nowhere'), 'BONES');
  assert.equal(canonicalFor('/'), ORIGIN);
  assert.equal(canonicalFor('/use/'), `${ORIGIN}/use`);
});

// ------------------------------------------------------- against the Figma file

const rawAssets = NAV.find((g) => g.title === 'Raw assets')?.items ?? [];
const rows = figma.index.filter((r) => r.group !== 'Foundations');

test('the registry has the rows of the Figma index, in its groups and its order', () => {
  const groups = [...new Set(rows.map((r) => r.group))].filter((g) => g !== 'Raw assets');
  assert.deepEqual(COMPONENT_GROUPS, groups);
  const held = new Set(FIGMA_ONLY.map((f) => f.name));
  const expected = rows.filter((r) => r.group !== 'Raw assets' && !held.has(r.name)).map((r) => `${r.group} / ${r.name}`);
  assert.deepEqual(REGISTRY.map((c) => `${c.group} / ${c.name}`), expected);
});

test('every row of the Figma index is a page here or is listed as Figma only, and no list names a row that is gone', () => {
  const here = new Set([...REGISTRY.map((c) => c.name), ...rawAssets.map((i) => i.label)]);
  const held = new Set(FIGMA_ONLY.map((f) => f.name));
  for (const r of rows) assert.ok(here.has(r.name) !== held.has(r.name), `${r.name} must be a page or be listed as Figma only, and not both`);
  const names = new Set(rows.map((r) => r.name));
  for (const f of FIGMA_ONLY) assert.ok(names.has(f.name), `${f.name} is listed as Figma only but is not in the index`);
});

test("the Figma index's docs links open the pages the site has", () => {
  for (const r of figma.index) {
    if (!r.docs) continue;
    assert.ok(PATHS.includes(r.docs), `${r.name} links to ${r.docs}, which is not a page`);
    const entry = REGISTRY.find((c) => c.name === r.name);
    if (entry) assert.equal(r.docs, `/components/${entry.slug}`, `${r.name}'s docs link`);
  }
  for (const c of REGISTRY) assert.ok(figma.index.some((r) => r.docs === `/components/${c.slug}`), `the index has no docs link to ${c.name}`);
  for (const i of rawAssets) assert.ok(figma.index.some((r) => r.docs === i.to), `the index has no docs link to ${i.label}`);
});

test('an entry is named for the component set at its node', () => {
  const sets: Record<string, string> = figma.sets;
  for (const c of REGISTRY) assert.equal(c.figma, sets[c.node], `${c.name} (${c.node})`);
});

/** '#ffffff@0.7' for 'rgba(255, 255, 255, 0.7)', '#e90441' for '#E90441': the snapshot's spelling. */
function spelled(value: string) {
  const rgba = value.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/);
  if (!rgba) return value.toLowerCase();
  return `#${[rgba[1], rgba[2], rgba[3]].map((v) => Number(v).toString(16).padStart(2, '0')).join('')}@${Number(rgba[4])}`;
}

test('every Figma variable with a token holds the token, and the rest are the two families the page shows', () => {
  const c = tokens.colors;
  const paired: Record<string, string> = {
    'bg/default': c.background.default, 'bg/paper': c.background.paper, 'bg/elevated': c.background.elevated,
    'text/primary': c.text.primary, 'text/secondary': c.text.secondary, 'text/disabled': c.text.disabled,
    border: c.border, primary: c.primary, secondary: c.secondary, success: c.success, warning: c.warning, error: c.error, info: c.info,
    ...Object.fromEntries(Object.entries(c.rarity).map(([k, v]) => [`rarity/${k}`, v])),
  };
  const colour: Record<string, string> = figma.variables.color;
  for (const [name, value] of Object.entries(paired)) assert.equal(colour[name], spelled(value), name);
  const unpaired = Object.keys(colour).filter((name) => !(name in paired));
  assert.ok(unpaired.length > 0 && unpaired.every((name) => name.startsWith('accent/') || name.startsWith('game/')), `no token for ${unpaired.join(', ')}`);
  assert.deepEqual(figma.variables.space, Object.values(tokens.space));
  assert.deepEqual(figma.variables.radius, tokens.radius);
});

// ------------------------------------------------- icons, drawings and logos

test('the Icons page draws the Figma icon set, one module an icon', () => {
  const generated = read('apps/bones/src/site/pages/assets/icons.generated.ts');
  const drawn = [...generated.matchAll(/\{ name: '([a-z0-9_]+)', module: '(\w+)'/g)];
  assert.deepEqual(drawn.map((m) => m[1]), figma.icons, 'run node scripts/bones/icons.mjs');
  for (const [, name, module] of drawn) assert.ok(/Sharp$/.test(module) || name === 'apple' || name === 'google', `${name} is drawn by ${module}, not the Sharp cut`);
});

test('every drawing shown is a copy of one the wiki serves', () => {
  for (const d of ART) {
    assert.ok(existsSync(at(inPublic(d.src))), `${d.src} is missing: run node scripts/bones/art.mjs`);
    assert.ok(readFileSync(at(inPublic(d.src))).equals(readFileSync(at(`apps/web/public${d.source}`))), `${d.src} differs from ${d.source}`);
    assert.ok(d.alt.length > 15, `${d.src} needs a description`);
  }
});

test('every logo is there in three colours, and the red one is the brand red', () => {
  for (const mark of LOGO_MARKS) {
    for (const colour of LOGO_COLOURS) assert.ok(existsSync(at(inPublic(logoSrc(mark, colour)))), `${logoSrc(mark, colour)} is missing: run node scripts/bones/logos.mjs`);
    const red = read(inPublic(logoSrc(mark, 'red')));
    assert.ok(red.includes(`fill="${tokens.colors.primary}"`), `${mark.name} in red is not ${tokens.colors.primary}`);
    assert.ok(!/fill="(#FFFFFF|white)"/i.test(red), `${mark.name} in red still has a white fill`);
  }
});

// ------------------------------------------------------------ one cut of icon

/**
 * Hollow glyphs kept on purpose, and the two brand marks, which have no Sharp
 * module: an outline that would turn solid in the Sharp cut stays Outlined.
 */
const NOT_SHARP = ['BookmarksOutlined', 'LightModeOutlined', 'DarkModeOutlined', 'Apple', 'Google'];

test('every icon the apps and the package import is the Sharp cut, the cut of the Figma set', () => {
  const walk = (dir: string): string[] => readdirSync(at(dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  const strays: string[] = [];
  for (const dir of ['apps/web/src', 'apps/hero-corp/src', 'apps/bones/src', 'packages/ui/src']) {
    for (const file of walk(dir)) {
      for (const [, module] of read(file).matchAll(/from '@mui\/icons-material\/(\w+)'/g)) {
        if (!module.endsWith('Sharp') && !NOT_SHARP.includes(module)) strays.push(`${file}: ${module}`);
      }
    }
  }
  assert.deepEqual(strays, []);
});
