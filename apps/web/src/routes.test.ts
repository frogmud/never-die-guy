/**
 * Every internal link the app hardcodes must land on a route that exists.
 *
 * The faction redirect pointed at a category no article has for months and
 * nothing noticed, because no test reads the route table. This one does: it
 * gathers the route paths from App.tsx, then every literal target in the
 * source (Navigate targets, `to="/..."`, `href="/..."`, `path: '/...'`) and
 * the wiki's moved-routes map, and checks each against the table. Wiki
 * article targets must also exist in the staging snapshot, and a hash on
 * /help must name a section. Text-parsed on purpose: importing App.tsx would
 * pull the whole app under node.
 *
 * NEVER DIE GUY
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeArchiveUrl, movedBeforeArchive } from './data/before-archive.ts';
import { WIKI_MOVED } from './screens/wiki/moved.ts';
import { groups } from './screens/wiki/comic/groups.ts';
import { routePaths } from './test/route-table.ts';

const src = dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFileSync(join(src, rel), 'utf8');

const sourceFiles = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f) && !f.endsWith('.d.ts'))
  .map((f) => [f, read(f)] as const);

const staging = JSON.parse(readFileSync(join(src, '../../../content/wiki/staging/published.json'), 'utf8'));
const articleRoutes = new Set<string>((staging.content.articles as { route: string }[]).map((a) => a.route));

const helpAnchors = new Set([...read('screens/help/HelpCenter.tsx').matchAll(/<HelpSection id="([^"]+)"/g)].map((m) => m[1]));

/** Static routes are matched exactly; the wiki's parameter routes are checked against real data. */
function resolves(target: string): string | null {
  const [pathAndQuery, hash] = target.split('#');
  const path = pathAndQuery.split('?')[0];
  if (path === '/help' && hash && !helpAnchors.has(hash)) return `no help section "${hash}"`;
  if (routePaths.includes(path)) return null;
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'wiki') {
    if (parts.length === 2) return groups[parts[1]] ? null : `no wiki category "${parts[1]}"`;
    if (parts.length === 3) return articleRoutes.has(path) ? null : 'no such article in the staging snapshot';
  }
  return 'no route';
}

test('the route table has the pages the app links to', () => {
  for (const p of ['/', '/play', '/read', '/wiki', '/wiki/:category', '/wiki/:category/:id', '/help', '/settings']) {
    assert.ok(routePaths.includes(p), `route ${p} is missing from App.tsx`);
  }
});

test('old archive links keep a shared scan or numeric index before the portfolio section', () => {
  const base = 'https://kev.studio/work/never-die-guy';
  const section = '#before-never-die-guy';
  assert.equal(beforeArchiveUrl(), base + section);
  for (const art of ['flabbergastly-02', '0', '48']) {
    assert.equal(beforeArchiveUrl(art), base + '?art=' + art + section);
  }
  assert.equal(beforeArchiveUrl(''), base + section);
  assert.equal(movedBeforeArchive(new URL('https://neverdieguy.com/before-never-die-guy/?art=flabbergastly-02')), base + '?art=flabbergastly-02' + section);
  assert.equal(movedBeforeArchive(new URL('https://neverdieguy.com/credits?art=flabbergastly-02')), null);
});

test('every hardcoded internal link lands on a route', () => {
  const targets = new Map<string, string>();
  for (const [file, text] of sourceFiles) {
    for (const m of text.matchAll(/(?:\bto|\bhref)="(\/[^"]*)"|\bpath: '(\/[^']*)'|Navigate to="(\/[^"]*)"/g)) {
      const t = m[1] ?? m[2] ?? m[3];
      if (t) targets.set(t, file);
    }
  }
  assert.ok(targets.size >= 10, `expected to find the app's links, found ${targets.size}`);
  const dead = [...targets].map(([t, file]) => [t, file, resolves(t)] as const).filter(([, , why]) => why);
  assert.deepEqual(dead, [], `dead links: ${dead.map(([t, f, why]) => `${t} (${f}: ${why})`).join('; ')}`);
});

test('every moved wiki route points somewhere real', () => {
  for (const [from, to] of Object.entries(WIKI_MOVED)) {
    assert.ok(from.startsWith('/wiki/'), `${from} is not a wiki route`);
    assert.equal(resolves(to), null, `${from} moves to ${to}, which does not resolve`);
  }
});
