/**
 * The Vite plugin that makes a build installable.
 *
 * At build time only, and never for the test's node build or the download:
 *
 * - `sw.ts` is built to `/sw.js`, one file with no imports, and the build's
 *   own file list (`build-list.ts`) is written into it.
 * - `/manifest.webmanifest` is written from `manifest.ts`, with the ground
 *   from the tokens.
 * - `index.html` gains the links to the manifest and the touch icon.
 *
 * No dependency: the list is what the bundler itself reports.
 *
 * With `VITE_WORKER_OFF=1` in the build's environment, `/sw.js` is the off
 * switch (`off.ts`) instead, and no list is written.
 *
 * NEVER DIE GUY
 */
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { tokens } from '../../../../packages/tokens/src/index.ts';
import { buildList, type BuiltChunk } from './build-list.ts';
import { MANIFEST_PATH, TOUCH_ICON, webManifest } from './manifest.ts';
import { OFF_WORKER, workerOff } from './off.ts';

export const WORKER_FILE = 'sw.js';
const PLACEHOLDER = /(['"`])__NDG_BUILD_LIST__\1/g;

interface OutputChunk { type: 'chunk'; fileName: string; isEntry: boolean; imports: string[]; dynamicImports: string[]; facadeModuleId: string | null; code: string; viteMetadata?: { importedCss: Set<string> } }

export function installPlugin({ off = workerOff(process.env) }: { off?: boolean } = {}): Plugin {
  let ssr = false;
  return {
    name: 'ndg-install',
    apply: 'build',
    enforce: 'post',
    configResolved(config) { ssr = Boolean(config.build.ssr); },
    buildStart() {
      if (ssr) return;
      if (off) this.emitFile({ type: 'asset', fileName: WORKER_FILE, source: OFF_WORKER });
      else this.emitFile({ type: 'chunk', id: fileURLToPath(new URL('./sw.ts', import.meta.url)), fileName: WORKER_FILE });
      this.emitFile({ type: 'asset', fileName: MANIFEST_PATH.slice(1), source: JSON.stringify(webManifest({ ground: tokens.colors.background.default }), null, 2) });
    },
    transformIndexHtml(html) {
      if (ssr) return html;
      return {
        html,
        tags: [
          { tag: 'link', attrs: { rel: 'manifest', href: MANIFEST_PATH }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'apple-touch-icon', href: TOUCH_ICON }, injectTo: 'head' },
          // An installed copy on an iPhone opens under a black status bar, the site's ground.
          { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
          { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'black' }, injectTo: 'head' },
        ],
      };
    },
    generateBundle(_options, bundle) {
      if (ssr || off) return;
      const worker = bundle[WORKER_FILE] as OutputChunk | undefined;
      const page = bundle['index.html'];
      if (!worker || worker.type !== 'chunk') this.error('the build wrote no service worker');
      if (!page || page.type !== 'asset') this.error('the build wrote no index.html for the service worker to keep');
      // A service worker is one classic script: a chunk split out of it could not load.
      if (worker.imports.length || worker.dynamicImports.length) this.error(`the service worker imports ${[...worker.imports, ...worker.dynamicImports].join(', ')}: nothing else may import what sw.ts does`);
      const chunks: BuiltChunk[] = Object.values(bundle)
        .filter((o): o is typeof o & OutputChunk => o.type === 'chunk')
        .map((c) => ({ fileName: c.fileName, isEntry: c.isEntry, imports: c.imports, css: [...(c.viteMetadata?.importedCss ?? [])], facadeModuleId: c.facadeModuleId }));
      const list = buildList(
        { html: String(page.source), chunks, fileNames: Object.keys(bundle), worker: WORKER_FILE },
        (text) => createHash('sha256').update(text).digest('hex').slice(0, 8),
      );
      let written = 0;
      worker.code = worker.code.replace(PLACEHOLDER, () => { written += 1; return JSON.stringify(JSON.stringify(list)); });
      if (written !== 1) this.error(`the service worker has ${written} places for the build's list, not one`);
    },
  };
}
