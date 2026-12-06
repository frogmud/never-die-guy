/**
 * The Vite plugin that builds the brawler into the site.
 *
 * `virtual:ndg-brawler` is the game's own sources (apps/game-brawler/src/),
 * joined by the game's own build (`buildModule` in its headless.mjs) into one
 * module: never the built page, and nothing of the bare page's own host. The
 * module runs nothing when it is read. The cabinet at /play asks for it with a
 * dynamic import, so it is a file of its own that arrives when /play opens and
 * is never part of the first download; `bundle.test.ts` holds both.
 *
 * The download's build (vite.offline.config.ts) does not carry this plugin:
 * the standalone game does not take the brawler.
 *
 * NEVER DIE GUY
 */
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';

export const BRAWLER_MODULE = 'virtual:ndg-brawler';
const RESOLVED = `\0${BRAWLER_MODULE}`;
const game = fileURLToPath(new URL('../../../../game-brawler/', import.meta.url));

export function brawlerPlugin(): Plugin {
  return {
    name: 'ndg-brawler',
    resolveId(id) {
      return id === BRAWLER_MODULE ? RESOLVED : undefined;
    },
    async load(id) {
      if (id !== RESOLVED) return undefined;
      // The address is worked out here, so the type checker does not follow it into a file of plain JavaScript.
      const { buildModule } = await import(pathToFileURL(`${game}headless.mjs`).href) as { buildModule(): string };
      for (const file of readdirSync(`${game}src`)) this.addWatchFile(`${game}src/${file}`);
      return buildModule();
    },
  };
}
