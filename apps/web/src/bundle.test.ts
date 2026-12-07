/**
 * What the browser downloads, by route.
 *
 * The September 30 first-download pass (docs/handoff/2026-09-30-first-download.md)
 * measured every route and moved what the first screen does not show behind
 * `utils/late.ts` and the lazy routes. Nothing guarded the result: one import
 * from the wrong file puts a route's code, or the whole wiki snapshot, back on
 * the first screen, and the build still passes. This test builds the app in
 * memory with its own Vite config (about ten seconds, as the hosting build
 * does, with the preview's switch on as every preview build has it) and reads
 * the chunk graph:
 *
 * - The entry's static closure (what `/` must download before React runs) is
 *   under a budget, and so is each route's extra. The budgets are today's
 *   numbers plus about a tenth; a dependency bump may nudge them, a stray
 *   import blows through them.
 * - The entry closure carries none of the engine, the wiki snapshot, the
 *   reader's spreads, the hosted-art bundle or a lazy route's screens.
 * - No chunk is imported both statically and dynamically from one place (the
 *   dynamic import then buys nothing), and every lazy route stays lazy.
 * - index.html preloads only what the entry closure needs, and the fonts it
 *   preloads are the files the CSS declares.
 * - Every hashed asset's name matches the pattern vercel.json caches for a
 *   year; a hash of another length would ship uncached.
 *
 * Both builds, the preview's and production's, must carry nothing of the
 * battle, its cards or the wiki's character art, in any chunk. The battle
 * left Play and then the repository on December 5, 2026
 * (docs/handoff/2026-12-05-battle-retired.md), and these guards hold it out
 * by its old paths and its words. Production must
 * also carry nothing of the reader's workshop edition.
 *
 * NEVER DIE GUY
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { srcDir } from './test/route-table.ts';
import { workspaceSources } from './test/build-app.ts';
import { INSTALLED_HOME, listIn } from './install/build-list.ts';
import { answerFor } from './install/answers.ts';
import { WORKER_FILE } from './install/plugin.ts';
import { MANIFEST_PATH, TOUCH_ICON } from './install/manifest.ts';
import { readWorkshopManifest, workshopFiles } from '../../../scripts/wiki/workshop-art.mjs';
import { MAKING_INTRO } from './data/making-never-die-guy.ts';

const webRoot = join(srcDir, '..');
const repoRoot = join(webRoot, '../..');

interface Chunk { fileName: string; code: string; isEntry: boolean; imports: string[]; dynamicImports: string[]; facadeModuleId?: string | null; modules: Record<string, { renderedLength: number }>; viteMetadata?: { importedCss: Set<string> } }
interface Asset { fileName: string; source: string | Uint8Array }
interface Built { chunks: Map<string, Chunk>; assets: Asset[]; entry: Chunk }

const builds = new Map<boolean, Promise<Built>>();

/** One build per switch (a preview's, or production's), shared by the tests that read it. */
function buildApp(preview: boolean): Promise<Built> {
  let built = builds.get(preview);
  if (!built) { built = buildOnce(preview); builds.set(preview, built); }
  return built;
}

async function buildOnce(preview: boolean): Promise<Built> {
  process.env.VITE_VACATION = '0';
  // The reader's workshop edition is the one switch between the two: previews carry it, production never does.
  process.env.VITE_WORKSHOP_ART = preview ? '1' : '0';
  // And Making Never Die Guy is the other, until the creator's next pass at it (`__MAKING__`, vite.config.ts).
  process.env.VITE_MAKING = preview ? '1' : '0';
  // The hosting build's default channel; the staging snapshot only adds articles to the lazy wiki chunks.
  delete process.env.NDG_WIKI_CHANNEL;
  const result = await build({
    configFile: join(webRoot, 'vite.config.ts'),
    root: webRoot,
    logLevel: 'error',
    build: { write: false, reportCompressedSize: false, outDir: join(webRoot, 'node_modules/.cache/bundle-test') },
    // The workspace packages resolve to their source, as the route test's build does, so no dist is
    // needed: CI runs the tests before the build.
    resolve: { alias: workspaceSources(webRoot) },
  });
  const output = (Array.isArray(result) ? result[0] : result) as { output: ({ type: 'chunk' } & Chunk | { type: 'asset' } & Asset)[] };
  const chunks = new Map<string, Chunk>();
  const assets: Asset[] = [];
  for (const o of output.output) {
    if (o.type === 'chunk') chunks.set(o.fileName, o);
    else assets.push(o);
  }
  // The page's entry. The service worker is an entry of its own (src/install/plugin.ts) and is read by its name.
  const entry = [...chunks.values()].find((c) => c.isEntry && c.fileName !== WORKER_FILE);
  assert.ok(entry, 'the build has no entry chunk');
  return { chunks, assets, entry };
}

const gz = (s: string | Uint8Array) => gzipSync(s).length;
const kb = (n: number) => `${(n / 1024).toFixed(1)} kB`;

/** The chunk and every chunk it imports statically, transitively: what the browser fetches before it can run. */
function closure(built: Built, file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const dep of built.chunks.get(file)!.imports) closure(built, dep, seen);
  return seen;
}

const sizeOf = (built: Built, files: Iterable<string>) => [...files].reduce((n, f) => n + gz(built.chunks.get(f)!.code), 0);
const modulesOf = (built: Built, files: Iterable<string>) => [...files].flatMap((f) => Object.keys(built.chunks.get(f)!.modules));
const short = (file: string) => file.replace(/-[A-Za-z0-9_-]{8}\.js$/, '');

/** The lazy route chunks, by the screen file that made them. */
function routeChunk(built: Built, screen: string): Chunk {
  const chunk = [...built.chunks.values()].find((c) => Object.keys(c.modules).some((id) => id.endsWith(screen)));
  assert.ok(chunk, `no chunk carries ${screen}`);
  return chunk;
}

/**
 * Budgets, gzipped, from the October 10, 2026 build plus about a tenth. The
 * entry closure is the whole first download of `/` but the CSS (about 1 kB);
 * each route's figure is what it adds to that.
 */
const BUDGET_KB = {
  entry: 165,
  routes: {
    // The shelf sat at 28.0 of 28 on November 14, 2026; the book's page manifest rides in its closure and grows with every page (the epilogue made it 139 spreads). The wiki art ledger rides there too: the superpowers follow-up made it 29.1 of 29 on November 18, 2026.
    // December 6, 2026: his final pages brought 36 matter pages (a cover and three leaves a chapter) and four more spreads into that manifest, and the shelf opens each chapter at its cover: 30.3 of 30. Raised by a kilobyte.
    // The same day the wiki was promoted, and the production build's shelf carries the eight issue guides' names and lead lines: 31.2 of 31. Raised by a kilobyte.
    'screens/wiki/comic/ComicShelf.tsx': 32,
    // The workshop edition's slim manifest (about 7 kB gz, previews only) and the subject ledger's full tier ride in the reader's closure since October 10.
    'screens/wiki/comic/ComicReader.tsx': 58,
    // The wiki was promoted on December 6, 2026, and this build is production's: the index carries the search index of all 49 articles, where it had carried an empty wiki's. 60.1 before, 95.6 with the wiki, which is what staging has served all along. That figure plus a tenth.
    'screens/wiki/WikiIndex.tsx': 105,
    // The article sat at 38.0 of 38 on November 14, 2026 (the wiki's content had grown into the tenth); the citation sheet's history entry made it 38.2. Reset to that day's figure plus a tenth.
    // It sat at 42.0 of 42 again on November 18, 2026; the picture table made it 42.8. Reset the same way.
    // It sat at 42.0 of 42 on November 18, 2026 (the wiki's content again); the lead picture's size on its element was the last few bytes (43 on its own branch; the picture tables' 47 covers both).
    // The promotion of December 6, 2026 again: an article's route carries the wiki's content, which production had none of. 45.1 before, 80.6 with the 49 articles. That figure plus a tenth.
    'screens/wiki/WikiEntity.tsx': 89,
    // Both machines dropped the Tooltip and Popper from their own download on November 19, 2026 (the money pile's, 11.4 kB gz: it arrives at idle now, `LateTooltip`). 37.4 and 59.7 that day, plus a tenth.
    // The table sat at 42,893 bytes of 43,008 on December 4, 2026. The arcade floor's cabinets moved out of `ArcadeFloor.tsx` into `cabinet-cells.ts` that day, so a second build draws the same cells: a cell names its ink and the component looks the colour up, which costs 131 bytes and put the table 16 over. One step up, for that.
    // The floor left the table's start screen on December 5, 2026, with the battle's links and the coupon's line (which had carried the store's catalog in): 39.2 that day, and that figure plus a tenth is the same 43.
    // The battle left the repository on December 5, 2026, and the table's ad card lost the counter sheet and the coupon's strip: 38.9 that day. That figure plus a tenth is still 43.
    // The table became a detour at /play/table on December 5, 2026 (cloud task 80): the cabinet's frame and its big button
    // are files of their own, which the brawler's screen shares, and the table's route also carries its way back to ready. 42.0 that day; still 43.
    'screens/table/TableScreen.tsx': 43,
    // The brawler's cabinet at /play (cloud task 80, December 5, 2026): the shell around the game, which is the frame, the
    // touch deck, the panel, the shop, the receipt and the pause. 21.6 that day, plus a tenth. The game itself is a
    // chunk of its own beside it, with its own budget below.
    'screens/play/PlayScreen.tsx': 24,
    // Help lost its battle section and its clip on December 5, 2026: 27.6 that day, plus a tenth.
    'screens/help/HelpCenter.tsx': 31,
    // The settings page previews the ads, so it carries the card that draws them: 17.3 before the ads became printed pieces, 18.8 with the bill, the counter and the poster, 19.4 with the billboard (November 19, 2026). That day's figure plus a tenth.
    // 18.6 on December 5, 2026, without the counter sheet and the coupon's strip; that figure plus a tenth is still 21.
    'screens/settings/SettingsIndex.tsx': 21,
  } as Record<string, number>,
};

/**
 * The brawler itself, built from `apps/game-brawler/src/` by `screens/play/brawler-plugin.ts`: one chunk of its own that
 * arrives when /play opens. 40.5 kB gzipped on December 5, 2026 (the sources joined and minified, the pixel face's
 * glyphs among them), plus a tenth. Raised from 45 to 47 the same day, on purpose: the second round's last three rules
 * (cloud tasks 63, 68 and 71: the taker, the die under a crate, the wind on the bridge) are 1.4 kB between them, on
 * the 44.6 the game was with its sound test, which makes 46.0. The next rule that grows it raises this again and says why.
 *
 * Raised from 47 to 50 with the handheld's save slots (cloud task 82, December 5, 2026): 2.7 kB on the 46.0, which makes
 * 48.7. The slots' rules and screens are the game's own sources, which the site joins whole, though only the handheld
 * file sets the value that opens them (`G.slots`), so the site pays for screens it never shows. Taking them out of the
 * site's join would be a second cut of the rules that nothing holds to the first: if the next two saves grow it the same
 * way, weigh that again before raising this.
 *
 * Raised from 50 to 52 with the run kept at each stage door and the banked bills (cloud task 83, December 6, 2026):
 * 1.6 kB on the 48.7, which makes 50.3. Weighed again, as the note above asks: the two saves are 4.3 kB of the chunk
 * between them, on a file only /play asks for, and the cut would have the site run a join that the brawler's own
 * tests do not play. It stays whole for now. The way to cut, if the records board (task 84) grows it again or he
 * asks: mark what only the handheld opens in the sources, have `buildModule()` leave it out for the site, and hold
 * the two joins to one receipt with the stand-in. That is written up in `docs/handoff/2026-12-06-run-kept-at-doors.md`.
 *
 * Not raised for the records board (cloud task 84, December 6, 2026): 1.6 kB on the 50.3, which makes 51.9, inside the
 * 52 with a tenth of a kilobyte left. The three saves are 5.9 kB of the chunk between them. The next rule that grows
 * it meets this budget, and the cut above is to be decided then, before a raise
 * (`docs/handoff/2026-12-06-records-board.md`).
 */
const BRAWLER = 'virtual:ndg-brawler';
const BRAWLER_BUDGET_KB = 52;

/** Modules the first screen never shows and must not pay for. */
const NOT_IN_ENTRY = [
  { name: 'the engine', test: (id: string) => id.includes('packages/ai-engine/') },
  { name: 'the wiki snapshot', test: (id: string) => id.includes('virtual:ndg-wiki') },
  { name: 'the reader\'s spreads', test: (id: string) => id.includes('virtual:ndg-reader') },
  { name: 'the hosted-art bundle', test: (id: string) => id.includes('hosted-art') || id.includes('in-app-art') || id.includes('workshop-art') },
  { name: 'the table', test: (id: string) => id.includes('/screens/table/') },
  { name: 'the battle', test: (id: string) => id.includes('/screens/battle/') },
  { name: 'the brawler or its cabinet', test: (id: string) => id.includes(BRAWLER) || id.includes('/screens/play/') || id.includes('/game-brawler/') },
  { name: 'the wiki screens', test: (id: string) => id.includes('/screens/wiki/') && !id.endsWith('/moved.ts') },
  { name: 'the reader\'s stylesheet', test: (id: string) => id.endsWith('comic-reader.css') || id.endsWith('comic-wiki.css') },
  { name: 'MUI\'s Dialog, Tooltip, Tabs, Select or Slider', test: (id: string) => /@mui\/material\/(esm\/)?(Dialog|Tooltip|Tabs|Tab|Select|Slider|Popper)\//.test(id) },
];

test('the first download and each route stay inside their budgets, and the entry carries nothing lazy', async (t) => {
  const built = await buildApp(true);
  const base = closure(built, built.entry.fileName);
  const baseSize = sizeOf(built, base);
  t.diagnostic(`entry closure ${[...base].map(short).join(' + ')}: ${kb(baseSize)} gz`);
  assert.ok(baseSize <= BUDGET_KB.entry * 1024, `the first download is ${kb(baseSize)} gz, over the ${BUDGET_KB.entry} kB budget: something new is imported eagerly`);

  // Nothing lazy rides in the entry.
  const ids = modulesOf(built, base);
  for (const { name, test: hit } of NOT_IN_ENTRY) {
    const found = ids.filter(hit);
    assert.deepEqual(found, [], `the first download carries ${name}: ${found.map((id) => id.replace(webRoot + '/', '')).slice(0, 5).join(', ')}`);
  }
  // Every lazy route is still a dynamic import of the entry and not in its static closure.
  for (const screen of Object.keys(BUDGET_KB.routes)) {
    const chunk = routeChunk(built, screen);
    assert.ok(!base.has(chunk.fileName), `${screen} is in the first download`);
    assert.ok(built.entry.dynamicImports.includes(chunk.fileName) || [...base].some((f) => built.chunks.get(f)!.dynamicImports.includes(chunk.fileName)), `${screen} is not lazy-loaded from the entry`);
  }

  // Each route's extra download.
  for (const [screen, budget] of Object.entries(BUDGET_KB.routes)) {
    const chunk = routeChunk(built, screen);
    const extra = [...closure(built, chunk.fileName)].filter((f) => !base.has(f));
    const size = sizeOf(built, extra);
    t.diagnostic(`${screen}: +${kb(size)} gz (${extra.map(short).join(', ')})`);
    assert.ok(size <= budget * 1024, `${screen} adds ${kb(size)} gz, over its ${budget} kB budget: ${extra.map(short).join(', ')}`);
  }

  // The brawler: one lazy chunk that holds the game and nothing else, asked for by the cabinet's screen and by the entry
  // beside it (App.tsx asks for both at once, so the game is not a second round trip behind its screen), in no route's
  // static closure, and under its own budget.
  const game = routeChunk(built, BRAWLER);
  assert.deepEqual(Object.keys(game.modules).filter((id) => !id.includes(BRAWLER)), [], 'the brawler\'s chunk carries something that is not the game');
  assert.deepEqual([...game.imports, ...game.dynamicImports], [], 'the game imports a chunk of the site');
  for (const chunk of built.chunks.values()) assert.ok(!chunk.imports.includes(game.fileName), `${short(chunk.fileName)} imports the game statically`);
  const cabinet = routeChunk(built, 'screens/play/PlayScreen.tsx');
  assert.ok(cabinet.dynamicImports.includes(game.fileName), 'the cabinet\'s screen does not ask for the game');
  t.diagnostic(`the brawler: ${kb(gz(game.code))} gz, ${kb(Buffer.byteLength(game.code))} as written`);
  assert.ok(gz(game.code) <= BRAWLER_BUDGET_KB * 1024, `the game is ${kb(gz(game.code))} gz, over its ${BRAWLER_BUDGET_KB} kB budget`);

  // The machine does not wait on the Tooltip: its piles' names show on a hover, long after the first paint, and
  // the Tooltip with Popper is a sixth of what the machine would otherwise download before it can draw.
  for (const screen of ['screens/table/TableScreen.tsx', 'screens/play/PlayScreen.tsx']) {
    const extra = [...closure(built, routeChunk(built, screen).fileName)].filter((f) => !base.has(f));
    const eager = modulesOf(built, extra).filter((id) => /@mui\/material\/(esm\/)?(Tooltip|Popper)\//.test(id) || id.includes('@popperjs/'));
    assert.deepEqual(eager.map((id) => id.replace(/.*node_modules\//, '')).slice(0, 5), [], `${screen} downloads the Tooltip before it can draw: import LateTooltip instead`);
  }

  // A chunk imported both ways from one place: the dynamic import buys nothing.
  for (const chunk of built.chunks.values()) {
    const both = chunk.imports.filter((d) => chunk.dynamicImports.includes(d));
    assert.deepEqual(both, [], `${short(chunk.fileName)} imports ${both.map(short).join(', ')} both statically and dynamically`);
  }

  // Every hashed file is cached for a year by vercel.json's pattern, which wants exactly eight hash characters.
  const hashed = /^assets\/.*-[A-Za-z0-9_-]{8}\.(js|css)$/;
  for (const name of [...built.chunks.keys(), ...built.assets.map((a) => a.fileName)]) {
    if (!name.startsWith('assets/') || !/\.(js|css)$/.test(name)) continue;
    assert.match(name, hashed, `${name} does not match the immutable cache pattern in vercel.json`);
  }
});

test('index.html preloads what the first screen needs and nothing else', async () => {
  const built = await buildApp(true);
  const html = String(built.assets.find((a) => a.fileName === 'index.html')?.source ?? '');
  assert.ok(html, 'the build emitted no index.html');
  const scripts = [...html.matchAll(/<script type="module"[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scripts, [`/${built.entry.fileName}`], 'index.html loads more than the one entry module');
  const preloads = [...html.matchAll(/<link rel="modulepreload"[^>]*href="([^"]+)"/g)].map((m) => m[1].slice(1));
  const base = closure(built, built.entry.fileName);
  for (const p of preloads) assert.ok(base.has(p), `${p} is preloaded but the entry does not import it statically`);
  for (const f of base) if (f !== built.entry.fileName) assert.ok(preloads.includes(f), `${f} is in the first download but not preloaded`);
  // The fonts index.html preloads are the files the CSS declares, by the same address, and they exist.
  const fonts = [...html.matchAll(/<link rel="preload" href="(\/fonts\/[^"]+)" as="font"/g)].map((m) => m[1]);
  assert.ok(fonts.length >= 3, 'index.html preloads fewer than three fonts');
  const css = readFileSync(join(srcDir, 'styles/ndg-faces.css'), 'utf8');
  for (const font of fonts) {
    assert.ok(existsSync(join(webRoot, 'public', font.split('?')[0])), `${font} is preloaded but not in public/`);
    assert.ok(css.includes(`url("${font}")`), `${font} is preloaded but no @font-face uses that URL`);
  }
  // Every face is the company's own, and its address carries its file's hash: /fonts/ is cached for a year,
  // so a cut built again under an old address would never reach a phone that has the old one.
  const declared = [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(declared.length >= 8, 'the font sheet declares fewer than eight faces');
  for (const url of declared) {
    const [, file, v] = /^(\/fonts\/ndg\/[A-Za-z-]+\.woff2)\?v=([0-9a-f]{8})$/.exec(url) ?? [];
    assert.ok(file, `${url} is not one of the company's faces at a hashed address`);
    assert.equal(createHash('sha256').update(readFileSync(join(webRoot, 'public', file))).digest('hex').slice(0, 8), v, `${file} was built again; run scripts/fonts/ndg-suite/app.py`);
  }
  // The licensed kit is loaded by nothing: no sheet, no chunk and no page names a file of it.
  for (const asset of built.assets) {
    if (/\.(css|html)$/.test(asset.fileName)) assert.ok(!String(asset.source).includes('fonts/pp'), `${asset.fileName} names a file of the licensed kit`);
  }
  for (const chunk of built.chunks.values()) assert.ok(!chunk.code.includes('fonts/pp'), `${short(chunk.fileName)} names a file of the licensed kit`);
  for (const image of [...html.matchAll(/<link rel="preload" href="([^"]+)" as="image"/g)].map((m) => m[1])) {
    assert.ok(existsSync(join(webRoot, 'public', image)), `${image} is preloaded but not in public/`);
  }
  // The CSS the entry needs is small; the reader's and the wiki's sheets ride with their routes.
  const entryCss = built.assets.filter((a) => a.fileName.startsWith('assets/index-') && a.fileName.endsWith('.css'));
  assert.equal(entryCss.length, 1, `the entry has ${entryCss.length} stylesheets`);
  assert.ok(gz(entryCss[0].source) < 4 * 1024, `the entry stylesheet is ${kb(gz(entryCss[0].source))} gz`);
});

for (const preview of [true, false]) {
  test(`the ${preview ? 'preview' : 'production'} build carries nothing of the battle`, async () => {
    const built = await buildApp(preview);
    const ids = modulesOf(built, built.chunks.keys());
    // The screens, the cast's lines and the engine's battle reducer and cards, by either extension (its source
    // here, its dist elsewhere). The table's ad read the store's catalog for its coupons until December 5, 2026.
    const battle = ids.filter((id) => id.includes('/screens/battle/') || id.includes('/data/battle-lines.') || /games\/ceelo\/(battle|cards)\.[jt]s$/.test(id));
    assert.deepEqual(battle.map((id) => id.replace(repoRoot + '/', '')), [], 'the build has battle code in it');
    // Nor the floor of cabinets the battle's start screen stood on.
    const floor = ids.filter((id) => /\/screens\/table\/(ArcadeFloor|cabinet-cells)\./.test(id));
    assert.deepEqual(floor.map((id) => id.replace(repoRoot + '/', '')), [], 'the build draws the arcade floor');
    // Nor the wiki's character art, which only the battle's cards and the wiki (empty on this channel) draw.
    for (const chunk of built.chunks.values()) {
      assert.ok(!chunk.code.includes('Four five six'), `${short(chunk.fileName)} carries the battle's words`);
      // The brawler has a boss of that name on a later stage, in its own chunk: the name there is the brawler's, not a card's.
      if (!Object.keys(chunk.modules).some((id) => id.includes(BRAWLER))) assert.ok(!chunk.code.includes('Det. Dr. Clausen'), `${short(chunk.fileName)} carries the opponent cards`);
      assert.ok(!chunk.code.includes('Back to the battle') && !chunk.code.includes('Battle with'), `${short(chunk.fileName)} offers the battle`);
    }
    // Nor a recording: Help's clip of the battle and its poster left with it, and the dice table's is served from public/, never bundled.
    assert.deepEqual(built.assets.map((a) => a.fileName).filter((f) => /\.(mp4|webm)$/.test(f) || /battle/i.test(f)), [], 'the build ships a recording of the battle');
    // The table is there, lazily, and so is the brawler's cabinet, on a preview and on production alike.
    const table = routeChunk(built, 'screens/table/TableScreen.tsx');
    assert.ok(built.entry.dynamicImports.includes(table.fileName), 'the table is not lazy-loaded');
    const cabinet = routeChunk(built, 'screens/play/PlayScreen.tsx');
    assert.ok(built.entry.dynamicImports.includes(cabinet.fileName), 'the brawler\'s cabinet is not lazy-loaded');
    assert.ok(routeChunk(built, BRAWLER), 'the build has no brawler');
  });
}

test('a production build carries nothing of the workshop edition', async () => {
  const built = await buildApp(false);
  // Its pages and its switch exist on previews and staging only.
  assert.deepEqual(built.assets.map((a) => a.fileName).filter((f) => f.startsWith('comic/workshop/')), [], 'the production build ships workshop pages');
  for (const chunk of built.chunks.values()) {
    assert.ok(!chunk.code.includes('comic/workshop') && !chunk.code.includes('Workshop art'), `${short(chunk.fileName)} carries the workshop edition`);
  }
});

test('a production build carries nothing of Making Never Die Guy but its address, and a preview carries the page', async () => {
  // Off production until the creator's next pass (December 6, 2026): the page, its words and About's line for it
  // are a preview's and staging's. The address stays in the route table, where it replaces once to /about.
  const making = (id: string) => id.includes('/screens/archive/') || id.includes('/data/making-never-die-guy.');
  const words = [MAKING_INTRO, 'how this version got made'];
  const production = await buildApp(false);
  assert.deepEqual(modulesOf(production, production.chunks.keys()).filter(making).map((id) => id.replace(repoRoot + '/', '')), [], 'the production build has the page in it');
  for (const chunk of production.chunks.values()) {
    for (const text of words) assert.ok(!chunk.code.includes(text), `${short(chunk.fileName)} carries the page's words in production: "${text}"`);
  }
  assert.ok(production.entry.code.includes('/making-never-die-guy'), 'the production build no longer answers the page\'s address');
  const preview = await buildApp(true);
  const page = routeChunk(preview, 'screens/archive/MakingNeverDieGuy.tsx');
  assert.ok(preview.entry.dynamicImports.includes(page.fileName), 'the page is not lazy-loaded on a preview');
  const all = [...preview.chunks.values()].map((c) => c.code).join('\n');
  for (const text of words) assert.ok(all.includes(text), `a preview build is missing the page's words: "${text}"`);
});

test('a preview build carries every page of the workshop edition', { skip: !readWorkshopManifest() }, async () => {
  const built = await buildApp(true);
  const emitted = new Set(built.assets.map((a) => a.fileName));
  for (const served of workshopFiles(readWorkshopManifest())) {
    assert.ok(emitted.has(served.slice(1)), `${served} is in the workshop manifest but not in the preview build`);
  }
});

// ---------------------------------------------------------------------------
// The installable site (cloud task 49, November 22, 2026): the service worker
// the build writes, and the list of the build's own files inside it.
// ---------------------------------------------------------------------------

for (const preview of [true, false]) {
  test(`the ${preview ? 'preview' : 'production'} build writes a service worker that keeps the shell and lists the build`, async () => {
    const built = await buildApp(preview);
    const worker = built.chunks.get(WORKER_FILE);
    assert.ok(worker, 'the build wrote no sw.js');
    // One classic script: nothing imported, nothing exported, and none of the app in it.
    assert.deepEqual([...worker.imports, ...worker.dynamicImports], [], 'the worker imports a chunk, which a service worker cannot load');
    assert.ok(!/^\s*(import|export)\b/m.test(worker.code), 'the worker is a module');
    assert.deepEqual(Object.keys(worker.modules).map((id) => id.replace(srcDir + '/', '')).sort(), ['install/answers.ts', 'install/build-list.ts', 'install/sw.ts']);
    assert.ok(gz(worker.code) < 4 * 1024, `the worker is ${kb(gz(worker.code))} gz`);
    // No chunk of the page carries the worker's modules, and the first download does not carry the registration.
    const base = closure(built, built.entry.fileName);
    assert.deepEqual(modulesOf(built, base).filter((id) => id.includes('/install/')), [], 'the first download carries the install code');
    const register = routeChunk(built, 'install/register.ts');
    assert.ok(built.entry.dynamicImports.includes(register.fileName), 'the registration is not a lazy import of the entry');

    const list = listIn(worker.code);
    const emitted = new Set([...built.chunks.keys(), ...built.assets.map((a) => a.fileName)]);
    // The shell: the page, exactly the first download and its sheet, what index.html preloads, and
    // the shelf's chunks and sheet, since installed the site opens on the shelf (November 23, 2026 review).
    assert.equal(list.shell[0], '/');
    const html = String(built.assets.find((a) => a.fileName === 'index.html')!.source);
    const preloads = [...html.matchAll(/<link rel="preload" href="([^"]+)"/g)].map((m) => m[1]);
    const shelf = routeChunk(built, INSTALLED_HOME);
    assert.ok(shelf.facadeModuleId?.endsWith(`/${INSTALLED_HOME}`), `the shelf's chunk is ${shelf.fileName}, split out for ${shelf.facadeModuleId}`);
    assert.ok(!base.has(shelf.fileName), 'the shelf is in the first download');
    const kept = closure(built, shelf.fileName, new Set(base));
    const css = [...kept].flatMap((f) => [...(built.chunks.get(f)!.viteMetadata?.importedCss ?? [])]);
    assert.ok(css.some((f) => /^assets\/index-/.test(f)) && css.length > 0, `the shell keeps no stylesheet: ${css.join(', ')}`);
    assert.deepEqual([...list.shell].sort(), [...new Set(['/', ...[...kept].map((f) => `/${f}`), ...css.map((f) => `/${f}`), ...preloads])].sort());
    for (const path of list.shell.slice(1)) {
      const file = path.split('?')[0].slice(1);
      assert.ok(emitted.has(file) || existsSync(join(webRoot, 'public', file)), `${path} is kept on install but the build has no such file`);
      assert.notEqual(answerFor({ method: 'GET', url: `https://neverdieguy.com${path}`, mode: 'cors', range: false }, 'https://neverdieguy.com'), 'pass', `${path} is kept on install but the worker would never answer it`);
    }
    // Nothing of the comic or the wiki's pictures is kept until it is seen.
    assert.deepEqual([...list.shell, ...list.files].filter((path) => /^\/(comic|assets\/wiki|assets\/help|assets\/before|downloads)\//.test(path)), []);
    // The list is the build's hashed files, each one, and nothing the build did not write.
    const hashed = [...emitted].filter((f) => /^assets\/[^/]*-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/.test(f) && !/\.(mp4|webm)$/.test(f)).map((f) => `/${f}`).sort();
    assert.deepEqual(list.files, hashed);
    assert.match(list.id, /^[0-9a-f]{8}$/);

    // The page links the manifest and the touch icon, and the build wrote the manifest.
    assert.ok(html.includes(`<link rel="manifest" href="${MANIFEST_PATH}">`), 'index.html does not link the manifest');
    assert.ok(html.includes(`<link rel="apple-touch-icon" href="${TOUCH_ICON}">`), 'index.html does not link the touch icon');
    const manifest = JSON.parse(String(built.assets.find((a) => a.fileName === MANIFEST_PATH.slice(1))?.source ?? 'null')) as { display: string } | null;
    assert.equal(manifest?.display, 'standalone');
  });
}

test('neither build\'s kept list names anything of the battle', async () => {
  for (const preview of [true, false]) {
    const built = await buildApp(preview);
    const list = listIn(built.chunks.get(WORKER_FILE)!.code);
    const named = [...list.shell, ...list.files].filter((path) => /battle|draft|bshits/i.test(path));
    assert.deepEqual(named, [], `the ${preview ? 'preview' : 'production'} worker names a file of the battle`);
    // And every file the worker names is a chunk or an asset the build wrote, which the test above reads for the battle's code and words.
    for (const path of list.files) assert.ok(built.chunks.has(path.slice(1)) || built.assets.some((a) => a.fileName === path.slice(1)), `${path} is listed but not built`);
  }
});

// ---------------------------------------------------------------------------
// The static page, as the second October 10 review read it. `todo` until fixed.
// ---------------------------------------------------------------------------

const indexHtml = () => readFileSync(join(webRoot, 'index.html'), 'utf8');

test('index.html preloads the stacked wordmark only where a screen draws it', { todo: 'P1 in the second review: the stacked wordmark (58 kB gzipped) is preloaded on a phone, where only the home page draws it' }, () => {
  const stacked = indexHtml().match(/<link rel="preload" href="\/logos\/never-die-guy-stacked[^>]*>/);
  assert.ok(stacked, 'the stacked wordmark is no longer preloaded');
  assert.match(stacked[0], /media="\(min-width: 769px\)"/, 'the stacked preload carries no media attribute, so every phone fetches it before the script');
});

test('the boot pulse stops under the stored Reduced motion choice, not only the system\'s', () => {
  assert.match(indexHtml(), /\.reduced-motion\s+\.ndg-boot\s+img\s*\{[^}]*animation:\s*none/, 'index.html has no .reduced-motion rule for the boot pulse');
});

test('every hashed asset the build emits is cached for a year by vercel.json', async () => {
  const built = await buildApp(true);
  const rules = (JSON.parse(readFileSync(join(repoRoot, 'vercel.json'), 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] }).headers
    .filter((h) => h.headers.some((x) => x.key === 'Cache-Control' && x.value.includes('immutable')))
    .map((h) => h.source);
  // Vercel's path-to-regexp sources: `/assets/:name(.*-[A-Za-z0-9_-]{8}\.js)` matches like the regexp inside the parens, anchored after /assets/.
  const matchers = rules.map((source) => {
    const m = source.match(/^\/assets\/:name\((.*)\)$/);
    return m ? new RegExp(`^assets/${m[1]}$`) : new RegExp(`^${source.slice(1).replace(/\(\.\*\)/g, '.*')}$`);
  });
  const uncached = [...built.chunks.keys(), ...built.assets.map((a) => a.fileName)].filter((name) => /-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/.test(name) && name.startsWith('assets/') && !matchers.some((re) => re.test(name)));
  assert.deepEqual(uncached, [], `hashed assets no immutable rule covers: ${uncached.join(', ')}`);
});
