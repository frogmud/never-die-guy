/**
 * QA cases from the October 10, 2026 logic review (`docs/handoff/2026-10-10-logic-review.md`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { siteMap } from '../src/site/siteMap.ts';
import * as content from '../src/site/content.ts';

const publicDir = join(import.meta.dirname, '../public');

/** Every string under `/photography/` anywhere in the site's data, with where it was found. */
function photoPaths(): { path: string; at: string }[] {
  const found: { path: string; at: string }[] = [];
  const seen = new Set<unknown>();
  const walk = (value: unknown, at: string) => {
    if (typeof value === 'string') {
      if (value.startsWith('/photography/')) found.push({ path: value, at });
      return;
    }
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    for (const [key, child] of Object.entries(value)) walk(child, `${at}.${key}`);
  };
  walk(siteMap, 'siteMap');
  walk(content, 'content');
  return found;
}

test('every photograph the site names exists under public', () => {
  const photos = photoPaths();
  assert.ok(photos.length > 0, 'the site names photographs');
  const missing = photos.filter((p) => !existsSync(join(publicDir, p.path)));
  assert.deepEqual(missing, [], `missing under apps/hero-corp/public: ${missing.map((m) => `${m.path} (${m.at})`).join(', ')}`);
});
