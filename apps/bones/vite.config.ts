import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'fs';
import path from 'path';
import { ORIGIN, PATHS, pageMetadata } from './src/site/nav';

/**
 * The version the site shows is the ui package's, read here so the two cannot
 * disagree: the package is what a visitor installs.
 */
const UI_VERSION: string = JSON.parse(readFileSync(path.resolve(__dirname, '../../packages/ui/package.json'), 'utf8')).version;

/**
 * While the site is closed, tell crawlers so in the static HTML. Injected at
 * build time rather than by the page, so a crawler that never runs scripts
 * still sees it and a launch check can curl for it.
 */
function closedNoindex(): Plugin {
  return {
    name: 'ndg-closed-noindex',
    transformIndexHtml(html) {
      if (process.env.VITE_VACATION !== '1') return html;
      return { html, tags: [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' }] };
    },
  };
}

/**
 * sitemap.xml, one entry per page of the sidebar, so a page added to nav.ts
 * is listed without a second edit. robots.txt points at it.
 */
function sitemap(): Plugin {
  return {
    name: 'ndg-sitemap',
    generateBundle() {
      const urls = PATHS.map((p) => `  <url><loc>${p === '/' ? ORIGIN : `${ORIGIN}${p}`}</loc></url>`).join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
}

/** Give link-preview crawlers the guide metadata before React loads. */
function guideEntry(): Plugin {
  return {
    name: 'bones-guide-entry',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const entry = bundle['index.html'];
        if (entry?.type !== 'asset' || typeof entry.source !== 'string') {
          this.error('Missing built HTML for the BONES guide');
        }
        const { title, canonical, description, socialDescription } = pageMetadata('/using-bones');
        const html = entry.source
          .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
          .replace(/(<link rel="canonical" href=")[^"]*/, `$1${canonical}`)
          .replace(/(<meta name="description" content=")[^"]*/, `$1${description}`)
          .replace(/(<meta property="og:url" content=")[^"]*/, `$1${canonical}`)
          .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, `$1${title}`)
          .replace(/(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*/g, `$1${socialDescription}`);
        this.emitFile({ type: 'asset', fileName: 'using-bones/index.html', source: html });
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), closedNoindex(), sitemap(), guideEntry()],
  define: { __BONES_VERSION__: JSON.stringify(UI_VERSION) },
  server: { port: 5177 },
  resolve: {
    // One copy of React and Emotion in the workspace, or MUI's context breaks.
    dedupe: ['react', 'react-dom', '@emotion/react', '@emotion/styled'],
    alias: {
      react: path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
    },
  },
  // No manualChunks, for the reason apps/hero-corp gives: this site is small
  // and the default chunking is correct.
});
