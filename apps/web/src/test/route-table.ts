/**
 * The route table, read from App.tsx as text.
 *
 * Shared by routes.test.ts (every hardcoded link lands on a route) and
 * routes-render.test.ts (every route mounts). Text-parsed on purpose: the
 * first test must not pull the whole app under node, and the second wants the
 * paths before it builds the app.
 *
 * NEVER DIE GUY
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** apps/web/src */
export const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..');

export const appSource = readFileSync(join(srcDir, 'App.tsx'), 'utf8');

/** Every literal `<Route path="...">` in App.tsx, in source order. The moved wiki routes are mapped from WIKI_MOVED and are not listed. */
export const routePaths = [...appSource.matchAll(/<Route[^>]*\spath="([^"]+)"/g)].map((m) => m[1]);
