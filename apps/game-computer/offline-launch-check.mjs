#!/usr/bin/env node
/**
 * The clean download and launch, outside the development environment: a
 * zip the download page serves, unzipped into a fresh folder with the
 * system's unzip, opened from its file:// URL in a headless Chrome, played
 * for a roll, photographed. Fails on any console error, uncaught exception,
 * failed resource load or request that leaves the folder (October 17, 2026).
 *
 * Both zips go through it. The zip with the comic must unzip to the pages
 * content/wiki/hosted-art.json records, file for file, and its start screen
 * must lead to the shelf and to a page drawn from the folder.
 *
 * One failed load is the game's own question and not a fault: with no comic/
 * folder beside the file, a build that has a book on its shelf asks for one
 * page of it (apps/web/src/standalone/comic-beside.ts) and the browser
 * reports the file that is not there. The check allows a failed load under
 * the missing comic/ and nothing else, and then holds the start screen to
 * saying nothing of the comic (November 21, 2026).
 *
 *   node apps/game-computer/offline-launch-check.mjs apps/web/public/downloads/never-die-guy-1.0.0.zip [--out <dir>]
 *   node apps/game-computer/offline-launch-check.mjs apps/game-computer/dist/never-die-guy-1.0.0-with-comic.zip [--out <dir>]
 *
 * The browser is CHROME in the environment, else the Playwright Chromium
 * under /opt/pw-browsers (this container), else the usual macOS, Linux and
 * Windows installs. Node only: the DevTools Protocol over node's own
 * WebSocket, nothing installed.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { COMIC_FOLDER, COMIC_LINK, OFFLINE_FILE, comicPages } from './offline-build.mjs';

// The publisher's legal name, as apps/web/src/data/publisher.ts records it.
const LEGAL_NAME = 'Kevin Grzejka Design LLC';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------- the browser

function onPath(name) {
  const dirs = (process.env.PATH ?? '').split(path.delimiter);
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', ''] : [''];
  for (const dir of dirs) for (const ext of exts) {
    const file = path.join(dir, name + ext);
    if (dir && fs.existsSync(file)) return file;
  }
  return null;
}

/** The first browser found, with where it came from, or null. */
export function findChrome() {
  if (process.env.CHROME) return { file: process.env.CHROME, from: 'CHROME' };
  const pw = '/opt/pw-browsers';
  if (fs.existsSync(pw)) {
    for (const dir of fs.readdirSync(pw).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()) {
      const file = path.join(pw, dir, 'chrome-linux/chrome');
      if (fs.existsSync(file)) return { file, from: pw };
    }
  }
  const local = process.env.LOCALAPPDATA ?? '';
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    local && path.join(local, 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const file of candidates) if (fs.existsSync(file)) return { file, from: 'a known install path' };
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'msedge']) {
    const file = onPath(name);
    if (file) return { file, from: 'PATH' };
  }
  return null;
}

/** Starts the browser headless with a fresh profile and returns the process and its DevTools port. */
async function launchChrome(chrome, profile) {
  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1440,1000',
    'about:blank',
  ];
  if (process.platform !== 'win32' && typeof process.getuid === 'function' && process.getuid() === 0) args.unshift('--no-sandbox');
  const child = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`the browser printed no DevTools port in 20 s:\n${stderr}`)), 20000);
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
      const m = /DevTools listening on ws:\/\/[^:]+:(\d+)\//.exec(stderr);
      if (m) { clearTimeout(timer); resolve(Number(m[1])); }
    });
    child.on('exit', (code) => { clearTimeout(timer); reject(new Error(`the browser exited with ${code} before listening:\n${stderr}`)); });
  });
  return { child, port };
}

// ---------------------------------------------------------------- the protocol

/** One DevTools session over node's WebSocket: send(method, params) and on(event). */
class Session {
  constructor(ws) {
    this.ws = ws;
    this.next = 1;
    this.pending = new Map();
    this.listeners = [];
    ws.addEventListener('message', (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id) {
        const p = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (!p) return;
        if (msg.error) p.reject(new Error(`${p.method}: ${msg.error.message}`));
        else p.resolve(msg.result);
      } else {
        for (const fn of this.listeners) fn(msg.method, msg.params);
      }
    });
  }
  static async open(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', () => reject(new Error(`could not connect to ${url}`)), { once: true });
    });
    return new Session(ws);
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.next++;
      this.pending.set(id, { method, resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(fn) { this.listeners.push(fn); }
  /** The value of an expression in the page, or a thrown error. */
  async eval(expression) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }
  close() { this.ws.close(); }
}

/** Polls `expression` until it is truthy, up to `ms`. */
async function until(session, expression, ms, what) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await session.eval(expression)) return;
    await sleep(100);
  }
  throw new Error(`${what} did not appear in ${ms / 1000} s`);
}

const clickButton = (label) => `(() => { const b = [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === ${JSON.stringify(label)}); if (!b) return false; b.click(); return true; })()`;
const hasButton = (label) => `[...document.querySelectorAll('button')].some((el) => el.textContent.trim() === ${JSON.stringify(label)})`;

// ---------------------------------------------------------------- the check

const value = (args, flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};

export async function main(args = process.argv.slice(2)) {
  const zip = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--out');
  if (!zip) { console.error('usage: node apps/game-computer/offline-launch-check.mjs <zip> [--out <dir>]'); return 2; }
  if (!fs.existsSync(zip)) { console.error(`no such file: ${zip}`); return 2; }

  // A fresh folder, as a download lands: unzipped by the system's unzip, nothing of the repository beside it.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ndg-offline-'));
  try {
    execFileSync('unzip', ['-o', '-q', path.resolve(zip), '-d', dir], { stdio: ['ignore', 'inherit', 'inherit'] });
  } catch (error) {
    if (error.code === 'ENOENT') { console.error(`unzip is not on PATH: unzip the file by hand and open ${OFFLINE_FILE} in a browser`); return 2; }
    throw error;
  }
  const page = path.join(dir, OFFLINE_FILE);
  const readme = path.join(dir, 'README.txt');
  if (!fs.existsSync(page)) { console.error(`the zip holds no ${OFFLINE_FILE}`); return 1; }
  const out = path.resolve(value(args, '--out') ?? dir);
  fs.mkdirSync(out, { recursive: true });

  const chrome = findChrome();
  if (!chrome) {
    console.error('no browser found: set CHROME to a Chrome, Chromium or Edge binary (the check looks at /opt/pw-browsers, the usual macOS, Linux and Windows installs, then PATH)');
    return 2;
  }

  const checks = [];
  const ok = (name, pass, detail = '') => { checks.push({ name, pass, detail }); };
  const problems = [];

  const requests = new Map();
  // The pages' folder, when the zip carries one. Without it, a load that fails under its address is the game asking whether it is there.
  const comicFolder = `${pathToFileURL(path.join(dir, COMIC_FOLDER)).href}/`;
  const comicBeside = fs.existsSync(path.join(dir, COMIC_FOLDER));
  const asksTheFolder = (url) => !comicBeside && typeof url === 'string' && url.startsWith(comicFolder);
  const asked = new Set();
  // With the folder: every page hosted-art.json records, each the recorded file, and nothing else.
  if (comicBeside) {
    const pages = comicPages();
    const wrong = pages.filter((page) => {
      const file = path.join(dir, page.name);
      return !fs.existsSync(file) || createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== page.sha256;
    });
    const unzipped = fs.readdirSync(path.join(dir, COMIC_FOLDER), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).length;
    ok("the comic's folder is the recorded pages", pages.length > 0 && wrong.length === 0 && unzipped === pages.length,
      wrong.length ? `${wrong.length} missing or changed, first ${wrong[0].name}` : `${unzipped} files, ${pages.length} recorded`);
  }
  const { child, port } = await launchChrome(chrome.file, path.join(dir, 'profile'));
  let session;
  try {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = targets.find((t) => t.type === 'page');
    if (!target) throw new Error('the browser has no page target');
    session = await Session.open(target.webSocketDebuggerUrl);
    session.on((method, params) => {
      if (method === 'Runtime.exceptionThrown') problems.push(`uncaught: ${params.exceptionDetails.exception?.description ?? params.exceptionDetails.text}`);
      if (method === 'Runtime.consoleAPICalled' && params.type === 'error') problems.push(`console.error: ${params.args.map((a) => a.value ?? a.description).join(' ')}`);
      if (method === 'Log.entryAdded' && params.entry.level === 'error') {
        if (asksTheFolder(params.entry.url)) asked.add(params.entry.url);
        else problems.push(`log: ${params.entry.text}${params.entry.url ? ` (${params.entry.url})` : ''}`);
      }
      if (method === 'Network.requestWillBeSent') requests.set(params.requestId, params.request.url);
      if (method === 'Network.loadingFailed') {
        const url = requests.get(params.requestId);
        if (asksTheFolder(url)) asked.add(url);
        else problems.push(`failed to load: ${url ?? params.requestId} (${params.errorText})`);
      }
      if (method === 'Network.responseReceived' && params.response.status >= 400) problems.push(`${params.response.status} for ${params.response.url}`);
    });
    await session.send('Page.enable');
    await session.send('Runtime.enable');
    await session.send('Log.enable');
    await session.send('Network.enable');

    const url = pathToFileURL(page).href;
    const loaded = new Promise((resolve) => session.on((method) => { if (method === 'Page.loadEventFired') resolve(); }));
    await session.send('Page.navigate', { url });
    await Promise.race([loaded, sleep(15000).then(() => { throw new Error('the page did not fire load in 15 s'); })]);
    await until(session, hasButton('New game'), 10000, 'the start screen');
    await sleep(300);

    const shot = async (name) => {
      const { data } = await session.send('Page.captureScreenshot', { format: 'png' });
      const file = path.join(out, name);
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      return file;
    };
    const screenshots = [await shot('00-start.png')];

    const title = await session.eval('document.title');
    // The table's title is plain words with the name in running text (data/page-titles.ts, December 6, 2026).
    ok('the title carries the name', /never die guy/i.test(title), title);
    ok('the wordmark is in the document', await session.eval(`!!document.querySelector('[role="img"][aria-label="Never Die Guy"], img[alt="Never Die Guy"]')`), 'role img named Never Die Guy');
    ok("the publisher's legal name is in the document", await session.eval(`document.body.textContent.includes(${JSON.stringify(LEGAL_NAME)})`), LEGAL_NAME);
    ok('README.txt is beside the game', fs.existsSync(readme) && fs.readFileSync(readme, 'utf8').includes(LEGAL_NAME));
    if (!comicBeside) {
      ok('with no comic folder, the start screen says nothing of the comic', !(await session.eval(hasButton(COMIC_LINK))),
        asked.size ? `asked the folder for ${asked.size} file(s) and found none` : 'the folder was not asked for');
      ok('the folder is asked for one file at most', asked.size <= 1, [...asked].map((u) => u.slice(comicFolder.length)).join(', '));
    } else {
      // With the folder: the start screen leads to the shelf, the shelf to an issue, and the page on the stage is a file of the folder.
      await until(session, hasButton(COMIC_LINK), 5000, `the ${COMIC_LINK} link`).catch(() => {});
      const offered = await session.eval(clickButton(COMIC_LINK));
      ok('with the comic folder, the start screen offers the comic', offered, COMIC_LINK);
      if (offered) {
        const issue = `[...document.querySelectorAll('button')].find((el) => /^\\d\\d\\D/.test(el.textContent.trim()))`;
        await until(session, `location.hash.startsWith('#/read') && !!${issue}`, 5000, 'the shelf').catch(() => {});
        const shelf = await session.eval(`[...document.querySelectorAll('button')].filter((el) => /^\\d\\d\\D/.test(el.textContent.trim())).length`);
        ok('the shelf lists the issues', shelf > 0, `${shelf} issue(s) at ${await session.eval('location.hash')}`);
        await sleep(600);
        screenshots.push(await shot('00-shelf.png'));
        if (shelf > 0) {
          await session.eval(`${issue}.click()`);
          // The page on the stage: a picture of the folder at its drawn size, not a thumbnail or a sliver.
          const staged = `[...document.images].find((img) => img.currentSrc.startsWith(${JSON.stringify(comicFolder)}) && !/\\/(thumbs|slivers)\\//.test(img.currentSrc) && img.complete && img.naturalWidth >= 1024)`;
          await until(session, `!!${staged}`, 20000, 'a page on the stage').catch(() => {});
          const drawn = await session.eval(`(() => { const img = ${staged}; return img ? { src: img.currentSrc, width: img.naturalWidth, height: img.naturalHeight } : null; })()`);
          ok('the reader draws a page from the folder', !!drawn && /[?&]spread=/.test(await session.eval('location.hash')),
            drawn ? `${COMIC_FOLDER}/${drawn.src.slice(comicFolder.length)}, ${drawn.width} by ${drawn.height}` : `no page drew at ${await session.eval('location.hash')}`);
          await sleep(800);
          screenshots.push(await shot('00-reader.png'));
        }
        // Back to the table for the game itself.
        await session.eval(`location.hash = '#/'`);
        await until(session, hasButton('New game'), 5000, 'the start screen again');
        await sleep(300);
      }
    }

    const started = await session.eval(clickButton('New game'));
    ok('New game starts a match', started);
    await until(session, hasButton('Roll'), 5000, 'the Roll button');
    await sleep(600);
    screenshots.push(await shot('01-new-game.png'));

    const rolled = await session.eval(clickButton('Roll'));
    // The dice tumble for 560 ms and the house answers; a moment more for the headline to settle.
    await sleep(1800);
    const headline = await session.eval(`(document.querySelector('[role="status"]') || {}).textContent || ''`);
    ok('Roll throws the dice', rolled && headline.trim().length > 0, headline.trim());
    screenshots.push(await shot('02-roll.png'));

    // Chrome reports the inlined pictures (data:) as requests too; they never leave the file.
    const left = [...requests.values()].filter((u) => !/^(file|data|blob):/.test(u));
    ok('no request leaves the folder', left.length === 0, left.length ? left.map((u) => u.slice(0, 120)).join(', ') : `${requests.size} request(s), all file: or data:`);
    ok('no console error, exception or failed load', problems.length === 0, problems.join('; '));

    const failed = checks.filter((c) => !c.pass);
    console.log('Offline launch check');
    console.log(`  zip:         ${path.resolve(zip)}`);
    console.log(`  unzipped to: ${dir}`);
    console.log(`  browser:     ${chrome.file} (from ${chrome.from})`);
    console.log(`  page:        ${url}`);
    console.log(`  title:       ${title}`);
    for (const c of checks) console.log(`  [${c.pass ? 'ok' : 'FAIL'}] ${c.name}${c.detail ? `: ${c.detail}` : ''}`);
    console.log('  screenshots:');
    for (const s of screenshots) console.log(`    ${s}`);
    console.log(failed.length ? `  ${failed.length} check(s) failed` : '  all checks passed');
    return failed.length ? 1 : 0;
  } finally {
    session?.close();
    child.kill();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => process.exit(code), (error) => { console.error(error.message); process.exit(1); });
}
