/**
 * The standalone game: the dice table and the comic's shelf and reader, the
 * shared source of the computer download and the iPhone app
 * (docs/handoff/2026-11-21-three-builds.md). `NDG_TARGET` picks the output:
 *
 * - `computer` (the default): one self-contained HTML file that opens from a
 *   file:// URL, offline, in a current browser. The release script
 *   (apps/game-computer/offline-build.mjs) runs this build, zips the file with
 *   a README and records it for the download page (October 17, 2026).
 * - `ios`: the same tree as an ordinary folder, dist/ios, with index.html, a
 *   module script and a stylesheet at addresses relative to it, for an app's
 *   shell to wrap (November 21, 2026).
 *
 * The test (src/offline.test.ts) builds both in memory and reads the output
 * for what must and must not be in it.
 *
 * The entry is offline.html -> src/standalone/main.tsx. The battle, the
 * wiki, the workshop edition and the analytics are off by construction:
 * nothing of the table imports the battle, __WORKSHOP_ART__ is false,
 * '@vercel/analytics/react' resolves to a stub, Root.tsx's import of the website's App resolves to
 * nothing, the reader's host resolves to the standalone one, which has no
 * wiki, and the build stops if a module of the battle or the wiki is loaded
 * all the same (`withoutSite`).
 *
 * The comic: the shelf and the reader read `virtual:ndg-reader`, the
 * reader's slice of the release (scripts/wiki/content.mjs), and the hosted
 * manifest with every address moved under `./comic`
 * (scripts/wiki/hosted-art-bundle.mjs). The pages themselves are not in the
 * output: they are a folder beside the file, or inside the app's bundle.
 *
 * Fonts: the file carries the company's own faces (NDG Sans, NDG Mono, NDG
 * Pixel, drawn in scripts/fonts/; November 21, 2026), inlined as data URIs
 * from the sheet the website loads, so the download reads as the site does.
 * Only the cuts the table and the reader set are in it: no Light and no
 * italic, which are the Diepedia's. No byte of the licensed Pangram Pangram
 * kit is, and there is no switch that puts one in. The free pixel fallback
 * m6x11plus is inlined behind the pixel face as on the site.
 *
 * NEVER DIE GUY
 */

import { wikiContentPlugin } from '../../scripts/wiki/content.mjs';
import { hostedArtBundlePlugin } from '../../scripts/wiki/hosted-art-bundle.mjs';
import { inAppArtworkPlugin } from '../../scripts/wiki/in-app.mjs';
import { workshopArtPlugin } from '../../scripts/wiki/workshop-art.mjs';
import { defineConfig, normalizePath, type Plugin, type Rollup, type UserConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { existsSync, readFileSync } from 'fs';

const version: string = JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')).version;

/** The file the computer build leaves, and the one the zip carries. */
export const OFFLINE_FILE = 'NEVER DIE GUY.html';

/** What the build is for: the one file a computer opens from disk, or the folder an iPhone app wraps. */
export type Target = 'computer' | 'ios';
export const TARGETS: readonly Target[] = ['computer', 'ios'];

/** `NDG_TARGET`, read when the build is asked for; unset is the computer's. Anything else is a mistake, never a default. */
export function targetOf(value: string | undefined = process.env.NDG_TARGET): Target {
  if (value === undefined || value === '') return 'computer';
  if (!TARGETS.includes(value as Target)) throw new Error(`NDG_TARGET is "${value}"; the standalone build has ${TARGETS.join(' and ')}`);
  return value as Target;
}

/**
 * Where the reader's pages are, from the page: a folder beside the file. The
 * packaging copies apps/web/public/comic/v1 there as it is, so
 * `/comic/v1/thumbs/x.webp` on the website is `./comic/thumbs/x.webp` here.
 */
export const COMIC_BASE = './comic';

const dataUri = (file: string, mime: string) => `data:${mime};base64,${readFileSync(file).toString('base64')}`;

/**
 * Root.tsx imports the website's App for its Root(); the standalone root
 * reads only Root's exported global styles. App's lazy routes would still
 * bundle (a call is a side effect), and with them the whole site and its
 * wiki, so that one import resolves to a component that renders nothing.
 */
function withoutApp(): Plugin {
  const root = normalizePath(path.resolve(__dirname, 'src/Root.tsx'));
  const stub = normalizePath(path.resolve(__dirname, 'src/standalone/app-stub.tsx'));
  return {
    name: 'ndg-offline-without-app',
    enforce: 'pre',
    resolveId(source, importer) {
      return importer && normalizePath(importer) === root && source === './App' ? stub : null;
    },
  };
}

/**
 * The shelf and the reader ask one module what stands around them
 * (src/screens/wiki/comic/reader-host.ts): on the website, the wiki, a
 * second window and the covers from the wiki's art ledger. Here that module
 * is src/standalone/reader-host.ts, which has none of them and imports
 * nothing of the wiki's.
 */
function standaloneHost(): Plugin {
  const site = normalizePath(path.resolve(__dirname, 'src/screens/wiki/comic/reader-host.ts'));
  const here = normalizePath(path.resolve(__dirname, 'src/standalone/reader-host.ts'));
  return {
    name: 'ndg-offline-reader-host',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!importer || !/(^|\/)reader-host(\.ts)?$/.test(source)) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      return resolved && normalizePath(resolved.id) === site ? here : null;
    },
  };
}

/**
 * What must never be in the standalone game, by the module it would arrive
 * in: the battle (retired, and out of the repository since December 5, 2026; the rule holds it out), the brawler and
 * its cabinet (the site's /play; the download does not take them, cloud task 80), the website's App,
 * and the wiki: its content, its article screens and its art ledgers. The
 * build stops at the first one loaded and names it, so a new import that
 * reaches the wiki fails here and not in a reader's download.
 */
export const NOT_STANDALONE: readonly { what: string; test: RegExp }[] = [
  { what: "the wiki's content (virtual:ndg-wiki)", test: /^\0ndg-wiki$/ },
  { what: 'the battle', test: /\/src\/screens\/battle\// },
  { what: 'the brawler or its cabinet', test: /\/src\/screens\/play\/|\/game-brawler\/|ndg-brawler/ },
  { what: "the website's App", test: /\/src\/App\.tsx$/ },
  { what: "the website's reader host", test: /\/src\/screens\/wiki\/comic\/reader-host\.ts$/ },
  { what: "the wiki's screens", test: /\/src\/screens\/wiki\/(?!comic\/)/ },
  { what: "the wiki's article renderer and pictures", test: /\/src\/screens\/wiki\/comic\/(ComicWiki|LinkPreview|WikiImage|WikiLightbox|EquipmentDetails|in-app-art|wiki-art|character-art|art-briefs|article-structure|picture-table)\./ },
  { what: "the wiki's art ledgers", test: /\/content\/wiki\/(subject-art|character-art|equipment)[^/]*\.json$/ },
];

function withoutSite(): Plugin {
  return {
    name: 'ndg-offline-without-site',
    enforce: 'pre',
    load(id) {
      const file = normalizePath(id.split('?')[0]);
      const found = NOT_STANDALONE.find((entry) => entry.test.test(file));
      if (found) this.error(`the standalone game must not carry ${found.what}: ${file} was imported`);
      return null;
    },
  };
}

/**
 * `virtual:ndg-offline-fonts.css`, imported by the entry: the pixel fallback
 * as a data URI, and the website's own font sheet (src/styles/ndg-faces.css)
 * with each file the table and the reader need inlined. The sheet's url("/fonts/ndg/...")
 * references are read from public/, where the website serves them.
 */
function offlineFonts(): Plugin {
  const id = 'virtual:ndg-offline-fonts.css';
  const resolved = '\0' + id;
  return {
    name: 'ndg-offline-fonts',
    resolveId(source) {
      return source === id ? resolved : null;
    },
    load(file) {
      if (file !== resolved) return null;
      const pixel = dataUri(path.resolve(__dirname, 'public/fonts/m6x11plus.ttf'), 'font/ttf');
      let css = `/* The previous pixel face, the fallback behind NDG Pixel (tokens.fonts.gaming). */\n` +
        `@font-face { font-family: 'm6x11plus'; src: url("${pixel}") format("truetype"); font-weight: normal; font-style: normal; font-display: swap; }\n`;
      const sheet = readFileSync(path.resolve(__dirname, 'src/styles/ndg-faces.css'), 'utf8');
      // The table and the reader set no prose and no emphasis: the Light and the italics stay on the website.
      const faces = (sheet.match(/@font-face \{[^}]*\}/g) ?? []).filter((face) => !/font-style: italic|font-weight: 300/.test(face));
      if (faces.length < 6) throw new Error(`the font sheet declares ${faces.length} faces the table can use`);
      for (const face of faces) {
        css += '\n' + face.replace(/url\("(\/fonts\/ndg\/[^"?]+)(?:\?[^"]*)?"\)/, (_, url: string) => {
          const file = path.resolve(__dirname, 'public', url.slice(1));
          if (!existsSync(file)) throw new Error(`a face of the sheet is not under public/: ${url}`);
          return `url("${dataUri(file, 'font/woff2')}")`;
        }) + '\n';
      }
      return css;
    },
  };
}

/** The page's icon, the skull, as a data URI: neither target has a file for a browser to ask the root for. */
function pageIcon(): Plugin {
  const icon = dataUri(path.resolve(__dirname, 'src/assets/ndg-skull-dome.svg'), 'image/svg+xml');
  return {
    name: 'ndg-offline-icon',
    transformIndexHtml: {
      order: 'post',
      handler: (html) => ({ html, tags: [{ tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml', href: icon }, injectTo: 'head' }] }),
    },
  };
}

/**
 * The app's folder: the page is index.html, which is the name a shell opens,
 * and everything beside it stays as Vite wrote it, at relative addresses.
 */
function asIndex(): Plugin {
  return {
    name: 'ndg-offline-as-index',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const page = bundle['offline.html'];
      if (!page || page.type !== 'asset') throw new Error('the standalone build emitted no offline.html');
      delete bundle[page.fileName];
      this.emitFile({ type: 'asset', fileName: 'index.html', source: page.source });
    },
  };
}

/**
 * One file. After Vite has written the page's tags, the one script chunk
 * and the one stylesheet go into the page itself, as a <script> at the end
 * of the body (a module script in the head is deferred; a classic one is
 * not, and the root must exist when it runs) and a <style> in the head,
 * and the page is renamed. Anything else in
 * the bundle is a mistake: an asset over the inline limit, or a second chunk.
 */
function singleFile(): Plugin {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return {
    name: 'ndg-offline-single-file',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const page = bundle['offline.html'];
      if (!page || page.type !== 'asset') throw new Error('the offline build emitted no offline.html');
      const chunks = Object.values(bundle).filter((o): o is Rollup.OutputChunk => o.type === 'chunk');
      const sheets = Object.values(bundle).filter((o): o is Rollup.OutputAsset => o.type === 'asset' && o.fileName.endsWith('.css'));
      const kept = new Set([page.fileName, ...chunks.map((c) => c.fileName), ...sheets.map((s) => s.fileName)]);
      const others = Object.keys(bundle).filter((file) => !kept.has(file));
      if (chunks.length !== 1) throw new Error(`the offline build has ${chunks.length} script chunks, not one: ${chunks.map((c) => c.fileName).join(', ')}`);
      if (sheets.length !== 1) throw new Error(`the offline build has ${sheets.length} stylesheets, not one`);
      if (others.length) throw new Error(`the offline build emitted files beside the page: ${others.join(', ')} (over assetsInlineLimit, or a public reference)`);
      const [chunk] = chunks;
      const [sheet] = sheets;

      let html = String(page.source);
      const scriptTag = new RegExp(`\\s*<script[^>]*\\ssrc="[^"]*${escape(chunk.fileName)}"[^>]*></script>`);
      const styleTag = new RegExp(`\\s*<link[^>]*\\shref="[^"]*${escape(sheet.fileName)}"[^>]*>`);
      if (!scriptTag.test(html)) throw new Error(`offline.html does not reference ${chunk.fileName}`);
      if (!styleTag.test(html)) throw new Error(`offline.html does not reference ${sheet.fileName}`);
      const code = chunk.code;
      const css = String(sheet.source);
      // A classic script ends at the first "</script" in its text, wherever it sits; a
      // "<!--" in script text can swallow one. Neither is in this code today, and the
      // second has no escape that is safe in every JavaScript context, so it is refused.
      if (/<!--/.test(code)) throw new Error('the offline script contains "<!--", which an HTML parser reads inside a script');
      if (/<\/style/i.test(css)) throw new Error('the offline stylesheet contains "</style"');
      // Replacer functions: the code carries "$`" and friends, which a replacement string reads as patterns.
      html = html.replace(scriptTag, () => '');
      html = html.replace(styleTag, () => `\n    <style>${css}</style>`);
      html = html.replace(/\s*<\/body>/, () => `\n    <script>${code.replace(/<\/script/gi, () => '<\\/script')}</script>\n  </body>`);

      delete bundle[chunk.fileName];
      delete bundle[sheet.fileName];
      delete bundle[page.fileName];
      this.emitFile({ type: 'asset', fileName: OFFLINE_FILE, source: html });
    },
  };
}

/**
 * A function, so `NDG_TARGET` is read when a build is asked for and not when
 * this module is first loaded: the test builds both targets in one process.
 */
export default defineConfig((): UserConfig => {
  const target = targetOf();
  const oneFile = target === 'computer';
  return {
    plugins: [
      withoutApp(),
      standaloneHost(),
      withoutSite(),
      // The reader's slice of the release, the empty review library a build always gets, no workshop edition, and the pages' addresses beside the file.
      wikiContentPlugin(),
      inAppArtworkPlugin(),
      workshopArtPlugin({ on: false }),
      hostedArtBundlePlugin({ base: COMIC_BASE }),
      offlineFonts(),
      react(),
      pageIcon(),
      oneFile ? singleFile() : asIndex(),
    ],
    define: { __WORKSHOP_ART__: 'false', __APP_VERSION__: JSON.stringify(version) },
    base: './',
    // No public folder: a public reference would stay an absolute path, which the test refuses.
    publicDir: false,
    resolve: {
      dedupe: ['react', 'react-dom', '@emotion/react', '@emotion/styled'],
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@vercel/analytics/react': path.resolve(__dirname, './src/standalone/analytics-stub.ts'),
        react: path.resolve(__dirname, './node_modules/react'),
        'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
      },
    },
    build: {
      outDir: oneFile ? 'dist/offline' : 'dist/ios',
      emptyOutDir: true,
      copyPublicDir: false,
      modulePreload: false,
      cssCodeSplit: false,
      // Every imported asset (the wordmark, the skull, the faces) inlines, in the folder too: an app opens it from its own bundle, and a picture in the page is a picture that cannot be missing.
      assetsInlineLimit: 64 * 1024 * 1024,
      chunkSizeWarningLimit: 8 * 1024,
      reportCompressedSize: false,
      rollupOptions: {
        input: path.resolve(__dirname, 'offline.html'),
        // The one file is a classic script with every import in it. The folder keeps Vite's own modules, the comic in a chunk of its own.
        output: oneFile ? { format: 'iife', inlineDynamicImports: true } : {},
      },
    },
  };
});
