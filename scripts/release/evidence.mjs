#!/usr/bin/env node
/**
 * Screenshots for the trademark record: the site as a visitor sees it, taken
 * by a headless Chromium over the DevTools Protocol and never touched. Each
 * capture is a PNG of the viewport beside a manifest that says where, when
 * and what: the URL, the viewport, the scroll offset, the UTC time, the HTTP
 * status, the page title, the footer's version, the build's commit and the
 * PNG's SHA-256, with the browser and the machine that took it (October 17,
 * 2026).
 *
 *   node scripts/release/evidence.mjs --out <dir> [--base https://neverdieguy.com]
 *       [--file "<path to the downloaded NEVER DIE GUY.html>"] [--rehearsal]
 *
 * The routes are /, /play, /download, /read and /wiki at 1440x900 and 402x874.
 * A page taller than the window comes out in as many viewport-sized files as
 * it needs (`-2`, `-3` and so on), scrolled as a reader would scroll;
 * Chromium's capture beyond the viewport drew a tall page's footer twice in
 * rehearsal, so it is not used. `--file` also opens the offline build from
 * its file:// URL for its launch screen. A base on localhost, 127.0.0.1 or
 * file:// is refused unless `--rehearsal` is passed, and then every file name
 * and the manifest carry the word, so a local run can never be mistaken for
 * a specimen.
 *
 * The page is never altered: no injected CSS, no DOM edits, no cookies. The
 * scripts run in the page read document.title, the version line and the
 * build meta, and scroll a tall page for the files after the first. Node 22,
 * no dependencies. The record's README is docs/release/evidence/README.md in
 * the private repository; that folder stays out of the public export.
 */

import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const TOOL_VERSION = 'ndg-evidence 1.0.0';
const DEFAULT_BASE = 'https://neverdieguy.com';
/** The pages the Statement of Use draws on, named as their files are. */
const ROUTES = [
  ['home', '/'],
  ['play', '/play'],
  ['download', '/download'],
  ['read', '/read'],
  ['wiki', '/wiki'],
];
/** A desktop and a phone; the phone's width is the one the app's own tests use. */
const VIEWPORTS = [
  [1440, 900],
  [402, 874],
];
/** After the load event, how long the page is left alone before the capture. */
const QUIET_MS = 1000;
/** After a scroll, how long the page is given to paint before the next capture. */
const SCROLL_MS = 250;
const LOAD_TIMEOUT_MS = 60_000;

const USAGE = `usage: node scripts/release/evidence.mjs --out <dir> [--base <https url>] [--file <NEVER DIE GUY.html>] [--rehearsal]

  --base       the deployed site (default ${DEFAULT_BASE}); https only
  --out        where the PNGs and manifest.json go (required)
  --file       a downloaded offline build, opened from its file:// URL for its launch screen
  --rehearsal  allow a localhost, 127.0.0.1 or file:// base; every file is named rehearsal`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fail(message) {
  console.error(`evidence: ${message}`);
  process.exit(1);
}

// ---------------------------------------------------------------- arguments

function parseArgs(argv) {
  const args = { base: DEFAULT_BASE, out: null, file: null, rehearsal: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--rehearsal') args.rehearsal = true;
    else if (arg === '--help' || arg === '-h') { console.log(USAGE); process.exit(0); }
    else if (arg === '--base' || arg === '--out' || arg === '--file') {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) fail(`${arg} needs a value\n${USAGE}`);
      args[arg.slice(2)] = value;
    } else fail(`unknown argument ${arg}\n${USAGE}`);
  }
  if (!args.out) fail(`--out <dir> is required\n${USAGE}`);
  if (args.file && !fs.existsSync(args.file)) fail(`--file ${args.file} does not exist`);
  return args;
}

/** A base that cannot be a specimen: the machine itself, or a file. */
export function isLocal(url) {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  return url.protocol === 'file:' || host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1' || host === '::1' || host.startsWith('127.');
}

function checkBase(base, rehearsal) {
  let url;
  try { url = new URL(base); } catch { fail(`--base is not a URL: ${base}`); }
  if (isLocal(url)) {
    if (!rehearsal) fail(`${base} is a local address, and a specimen comes from the deployed site. Pass --rehearsal for a local run; its files are named so.`);
  } else if (url.protocol !== 'https:') {
    fail(`--base must be https: ${base}`);
  }
  return url;
}

// ---------------------------------------------------------------- chromium

/** The browser: CHROME, this container's Playwright copy, then the usual places on each platform. */
export function findChromium(env = process.env) {
  if (env.CHROME) {
    if (fs.existsSync(env.CHROME)) return env.CHROME;
    fail(`CHROME is set to ${env.CHROME}, which does not exist`);
  }
  const candidates = [];
  try {
    const dirs = fs.readdirSync('/opt/pw-browsers').filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
    for (const d of dirs) candidates.push(path.join('/opt/pw-browsers', d, 'chrome-linux', 'chrome'));
  } catch { /* not this container */ }
  candidates.push(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  );
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    for (const dir of (env.PATH || '').split(path.delimiter)) if (dir) candidates.push(path.join(dir, name));
  }
  for (const root of [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA]) {
    if (!root) continue;
    candidates.push(path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'));
    candidates.push(path.join(root, 'Chromium', 'Application', 'chrome.exe'));
  }
  for (const candidate of candidates) if (fs.existsSync(candidate)) return candidate;
  fail('no Chromium found. Set CHROME to the browser executable (Google Chrome or Chromium), or install one: on macOS /Applications/Google Chrome.app, on Linux google-chrome or chromium on PATH, on Windows under Program Files.');
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function launch(chrome) {
  const port = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ndg-evidence-'));
  const args = [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    // The browser's own traffic stays off during a capture: no update checks,
    // no sync, no extensions, no metrics. None of these touch the page.
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-default-apps',
    '--disable-extensions',
    '--disable-client-side-phishing-detection',
    '--disable-domain-reliability',
    '--disable-search-engine-choice-screen',
    '--disable-features=OptimizationHints,Translate,MediaRouter,InterestFeedContentSuggestions',
    '--safebrowsing-disable-auto-update',
    '--no-pings',
    '--metrics-recording-only',
    `--user-data-dir=${profile}`,
    `--window-size=${VIEWPORTS[0][0]},${VIEWPORTS[0][1]}`,
  ];
  // The sandbox cannot run as root (a container, usually); nowhere else is it dropped.
  if (process.platform !== 'win32' && typeof process.getuid === 'function' && process.getuid() === 0) args.push('--no-sandbox');
  args.push('about:blank');
  const child = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  const origin = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) fail(`Chromium exited with ${child.exitCode}\n${stderr.trim()}`);
    try {
      const res = await fetch(`${origin}/json/version`);
      if (res.ok) return { child, origin, profile, version: await res.json() };
    } catch { /* not listening yet */ }
    await sleep(200);
  }
  child.kill();
  fail(`Chromium did not answer on ${origin} within 30 s\n${stderr.trim()}`);
}

// ---------------------------------------------------------------- the protocol

/** Just enough of the DevTools Protocol: a call with an id, and a wait for one event. */
class Session {
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', () => reject(new Error(`could not connect to ${url}`)), { once: true });
    });
    return new Session(ws);
  }

  constructor(ws) {
    this.ws = ws;
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Set();
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const call = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (!call) return;
        if (message.error) call.reject(new Error(`${call.method}: ${message.error.message}`));
        else call.resolve(message.result);
      } else {
        for (const listener of this.listeners) listener(message);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { method, resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  waitFor(method, timeoutMs) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.listeners.delete(listener); reject(new Error(`${method} did not fire within ${timeoutMs} ms`)); }, timeoutMs);
      const listener = (message) => {
        if (message.method !== method) return;
        clearTimeout(timer);
        this.listeners.delete(listener);
        resolve(message.params);
      };
      this.listeners.add(listener);
    });
  }

  close() { this.ws.close(); }
}

/**
 * The script that reads the page and changes nothing: the title, the version
 * line in the footer (or in the phone drawer, which the app keeps mounted)
 * and the build meta the hosting build injects.
 */
const READ_PAGE = `(() => {
  const version = (el) => {
    // No boundary before the v: the footer's copyright line and its version
    // run together in textContent ("...LLCv1.0.0").
    const m = el && /v\\d+\\.\\d+\\.\\d+(?:[-+][\\w.]+)?\\b/.exec(el.textContent || '');
    return m ? m[0] : null;
  };
  const meta = document.querySelector('meta[name="ndg-build"]');
  return {
    title: document.title,
    version: version(document.querySelector('footer')) || version(document.querySelector('[aria-label="Navigation"]')),
    build: meta ? meta.getAttribute('content') : null,
  };
})()`;

/** The other script: a scroll to the offset given, as a reader would, answering where the page landed. */
const scrollTo = (top) => `(() => { window.scrollTo({ top: ${top}, left: 0, behavior: 'instant' }); return window.scrollY; })()`;

async function evaluate(session, expression) {
  const { result, exceptionDetails } = await session.send('Runtime.evaluate', { expression, returnByValue: true });
  if (exceptionDetails) throw new Error(`the page script threw: ${exceptionDetails.text}`);
  return result.value;
}

/**
 * One page at one viewport: the window as the visitor sees it, and a document
 * taller than the window in further viewport-sized shots, scrolled a window
 * at a time, the last to the page's end. Never a capture beyond the viewport:
 * Chromium's drew a tall page's footer twice near the top in rehearsal
 * (October 17, 2026), and a capture must show nothing the page does not. The
 * app's play route scrolls inside the window and is one shot.
 */
async function capture(session, url, width, height) {
  // The viewport, and nothing else about the device: a phone's width lays the
  // page out as a phone would, at one CSS pixel per image pixel.
  await session.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  const loaded = session.waitFor('Page.loadEventFired', LOAD_TIMEOUT_MS);
  const nav = await session.send('Page.navigate', { url });
  if (nav.errorText) throw new Error(`${url}: ${nav.errorText}`);
  await loaded;
  await sleep(QUIET_MS);
  const read = await evaluate(session, READ_PAGE);
  const { cssContentSize } = await session.send('Page.getLayoutMetrics');
  const documentHeight = Math.ceil(cssContentSize.height);
  const shots = [];
  for (let top = 0, scrollY = 0; ; top += height) {
    if (top > 0) {
      const landed = await evaluate(session, scrollTo(top));
      if (!(landed > scrollY)) break; // the window scrolls no further
      scrollY = landed;
      await sleep(SCROLL_MS);
    }
    const timestamp = new Date().toISOString();
    const shot = await session.send('Page.captureScreenshot', { format: 'png' });
    shots.push({ scrollY, timestamp, png: Buffer.from(shot.data, 'base64') });
    if (scrollY + height >= documentHeight) break;
  }
  return { read, documentHeight, shots };
}

/** A plain request for the page, as any client would make it; null where there is no server (file://). */
async function httpStatus(url) {
  if (!/^https?:/.test(url)) return null;
  try {
    const res = await fetch(url, { redirect: 'follow' });
    await res.body?.cancel();
    return res.status;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- main

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const base = checkBase(args.base, args.rehearsal);
  const chrome = findChromium();
  const out = path.resolve(args.out);
  fs.mkdirSync(out, { recursive: true });
  const prefix = args.rehearsal ? 'rehearsal-' : '';

  const jobs = ROUTES.map(([name, route]) => ({ name, url: new URL(route, base).href }));
  if (args.file) jobs.push({ name: 'offline-launch', url: pathToFileURL(path.resolve(args.file)).href });

  const { child, origin, profile, version } = await launch(chrome);
  const captures = [];
  try {
    const targets = await (await fetch(`${origin}/json`)).json();
    const target = targets.find((t) => t.type === 'page');
    if (!target) fail('Chromium opened no page target');
    const session = await Session.connect(target.webSocketDebuggerUrl);
    try {
      await session.send('Page.enable');
      for (const job of jobs) {
        for (const [width, height] of VIEWPORTS) {
          const status = await httpStatus(job.url);
          const { read, documentHeight, shots } = await capture(session, job.url, width, height);
          shots.forEach(({ scrollY, timestamp, png }, i) => {
            // The window as it opened, then -2, -3 and so on down the page.
            const file = `${prefix}${job.name}-${width}x${height}${i ? `-${i + 1}` : ''}.png`;
            fs.writeFileSync(path.join(out, file), png);
            const sha256 = crypto.createHash('sha256').update(png).digest('hex');
            captures.push({ file, url: job.url, viewport: { width, height }, scrollY, documentHeight, timestamp, httpStatus: status, title: read.title, sha256, version: read.version, build: read.build });
            console.log(`${file}  ${status ?? '-'}  "${read.title}"  ${read.version ?? 'no version line'}  ${read.build ?? 'no build meta'}${scrollY ? `  scrolled to ${scrollY}` : ''}`);
          });
        }
      }
    } finally {
      session.close();
    }
  } finally {
    await stop(child);
  }

  const manifest = {
    tool: TOOL_VERSION,
    rehearsal: args.rehearsal,
    base: base.href,
    capturedAt: new Date().toISOString(),
    chromium: version.Browser,
    protocolVersion: version['Protocol-Version'],
    userAgent: version['User-Agent'],
    platform: `${os.platform()} ${os.release()} ${os.arch()}`,
    captures,
  };
  const manifestFile = path.join(out, `${prefix}manifest.json`);
  fs.writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${captures.length} captures, ${manifestFile}`);

  await removeProfile(profile);
}

/** SIGTERM lets Chromium close its profile; a browser still there after five seconds is killed. */
async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((resolve) => child.once('exit', () => resolve(true)));
  const timer = new Promise((resolve) => setTimeout(resolve, 5000, false).unref());
  child.kill('SIGTERM');
  if (!(await Promise.race([exited, timer]))) {
    child.kill('SIGKILL');
    await exited;
  }
}

/**
 * The browser's temporary profile, once the captures and the manifest are
 * safe. Chromium's helpers can still be closing files in it as the browser
 * goes, so a failed removal is tried once more after a moment, and a folder
 * left in the temp directory is no failure.
 */
async function removeProfile(profile) {
  for (let attempt = 1; ; attempt++) {
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
      return;
    } catch (error) {
      if (attempt < 2) { await sleep(1000); continue; }
      console.error(`evidence: could not remove the browser profile ${profile}: ${error.message}`);
      return;
    }
  }
}

// Run as a script; an import (a test of the helpers, say) gets the exports and nothing else.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => fail(error.stack || String(error)));
}
