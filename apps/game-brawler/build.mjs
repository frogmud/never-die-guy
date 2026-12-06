/**
 * Joins the sources into the one page: k-crew-through-jc.html.
 *   node apps/game-brawler/build.mjs          write it
 *   node apps/game-brawler/build.mjs --check  fail if the committed page is not its sources
 */
import fs from 'node:fs';
import { buildPage, sourceFiles } from './headless.mjs';

const out = new URL('./k-crew-through-jc.html', import.meta.url);
const page = buildPage();
if (process.argv.includes('--check')) {
  const have = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (have !== page) { console.error('k-crew-through-jc.html is not its sources: run node apps/game-brawler/build.mjs'); process.exit(1); }
  console.log('the page is its sources');
} else {
  fs.writeFileSync(out, page);
  console.log('built', sourceFiles().join(' '), (page.length / 1024).toFixed(1) + ' KB');
}
