#!/usr/bin/env node
/**
 * Copies the few drawings neverdie.design shows into apps/bones/public/art/.
 *
 * BONES is a separate deployment, so it cannot serve the game's files; it
 * carries its own copies. Each is byte for byte a file the wiki already
 * serves from apps/web/public, which scripts/wiki/provenance.test.ts holds to
 * the creator's own drawings, so nothing can be shown here that the wiki does
 * not show. The list is `ART` in apps/bones/src/site/art.ts, and
 * registry.test.ts fails when a copy differs from its source.
 *
 *   node scripts/bones/art.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const list = fs.readFileSync(path.join(repo, 'apps/bones/src/site/art.ts'), 'utf8');
const pairs = [...list.matchAll(/src: '(\/art\/[^']+)',[^\n]*source: '([^']+)'/g)].map((m) => ({ src: m[1], source: m[2] }));
if (!pairs.length) throw new Error('art.ts names no drawing');

fs.mkdirSync(path.join(repo, 'apps/bones/public/art'), { recursive: true });
for (const { src, source } of pairs) {
  fs.copyFileSync(path.join(repo, 'apps/web/public', source), path.join(repo, 'apps/bones/public', src));
  console.log(`${src}  <-  apps/web/public${source}`);
}
