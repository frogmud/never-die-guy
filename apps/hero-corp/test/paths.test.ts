import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pagesByPath, siteMap } from '../src/site/siteMap.ts';

/**
 * The corporate site's addresses (QA proposal A9, October 17, 2026).
 *
 * `HeroCorpPage` looks the router's splat up in `pagesByPath` as it comes, and
 * `vercel.json` sets no `trailingSlash`, so `/company/` and `/COMPANY` are
 * served and land on the corporate 404 (finding H2 in
 * docs/handoff/2026-10-10-logic-review.md). The first case is the live half:
 * every path in the site map is already in the one form a normalised lookup
 * would use, lowercase with no slash at either end, so the fix is a lookup
 * rule and not a data change. The second holds the finding as a `todo` until
 * the lookup normalises or Vercel redirects the slash.
 */

const srcDir = join(import.meta.dirname, '../src/site');
const normalise = (path: string) => path.toLowerCase().replace(/^\/+|\/+$/g, '');

test('every page path is lowercase with no slash at either end, so a normalised lookup can resolve it', () => {
  const paths = siteMap.flatMap((section) => section.pages.map((page) => page.path));
  assert.ok(paths.length >= 10, 'the site map has its pages');
  for (const path of paths) {
    assert.equal(path, normalise(path), `${path} is not in its normalised form`);
    assert.ok(pagesByPath.has(normalise(path)), `${path} is missing from the lookup`);
  }
});

test('finding H2: a trailing slash or an uppercase letter still finds the page', { todo: 'H2 in the logic review: HeroCorpPage hands the splat to pagesByPath.get unchanged and vercel.json sets no trailingSlash, so /company/ and /COMPANY are the corporate 404' }, () => {
  const page = readFileSync(join(srcDir, 'HeroCorpPage.tsx'), 'utf8');
  const vercel = JSON.parse(readFileSync(join(import.meta.dirname, '../vercel.json'), 'utf8')) as { trailingSlash?: boolean };
  // The lookup goes through a normalising step, or a helper that does, before pagesByPath.
  const normalised = /toLowerCase\(\)[\s\S]{0,120}pagesByPath\.get|pageForPath\(/.test(page);
  const slashHandled = vercel.trailingSlash === false || /replace\(\/[^/]*\\\/\+?\$/.test(page);
  assert.ok(normalised, 'the splat should be lowercased before the lookup (or go through a pageForPath helper that does)');
  assert.ok(slashHandled, 'a trailing slash should be stripped before the lookup, or vercel.json should set trailingSlash: false');
});
