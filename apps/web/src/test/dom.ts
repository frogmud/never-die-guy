/**
 * A browser for the route test: jsdom as node's globals, plus the few things
 * jsdom lacks and the app touches while it mounts.
 *
 * - matchMedia answers width, height, orientation, hover and pointer queries
 *   against the viewport set for each route, so phone layouts take their own
 *   branches.
 * - ResizeObserver and IntersectionObserver exist and never report; layout
 *   is all zeros in jsdom, so a report would be a size no browser gives.
 * - Images load: setting src fires load on the next tick with a 1024 square
 *   natural size, so the reader's issue preparation and the wiki's thumbnails
 *   finish the way they do on a fast connection.
 * - Scrolling and media playback are no-ops; AudioContext exists and makes
 *   nodes that connect to nothing, so Sound on runs the synth's code without
 *   a sound card.
 * - A canvas is the brawler's own stand-in (apps/game-brawler/headless.mjs):
 *   a small one that keeps its pixels, so the game at /play runs and draws
 *   under jsdom as it does under its own tests (cloud task 80).
 * - Date.now reads one fixed moment and Math.random restarts from one seed at
 *   every `reset`, which fixes the seed the table draws on mount.
 *
 * Anything jsdom reports (an uncaught error in a handler or a timer, or a call
 * to something it does not implement) is collected as a failure, and so is an
 * unhandled rejection.
 *
 * NEVER DIE GUY
 */
import { createRequire } from 'node:module';

type DOMWindow = Window & typeof globalThis;
interface VirtualConsole { on(event: 'jsdomError', listener: (error: Error) => void): void }
interface Jsdom {
  JSDOM: new (html: string, options: object) => { window: DOMWindow };
  VirtualConsole: new () => VirtualConsole;
}
const { JSDOM, VirtualConsole } = createRequire(import.meta.url)('jsdom') as Jsdom;

/** The brawler's stand-in canvas. The address is worked out here, so the type checker does not follow it into plain JavaScript. */
interface StandIn { width: number; height: number; readonly data: Uint8ClampedArray; getContext(): unknown }
const { Canvas } = await import(new URL('../../../game-brawler/headless.mjs', import.meta.url).href) as { Canvas: new () => StandIn };

export interface Viewport { name: string; width: number; height: number; phone: boolean }

export const DESKTOP: Viewport = { name: 'desktop', width: 1440, height: 900, phone: false };
export const PHONE: Viewport = { name: 'phone', width: 402, height: 874, phone: true };

/** Noon on September 30, 2026: what Date.now reads while a route mounts. */
const FIXED_NOW = Date.UTC(2026, 8, 30, 12);
const SEED = 0x5eed;

/** A small seeded generator (mulberry32), so every route draws the same numbers. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Evaluates the media queries the app writes: (min|max-)(width|height), orientation, hover, pointer, joined by `and`. */
function matches(query: string, v: Viewport): boolean {
  return query.replace(/^@media\s*/, '').split(/\s+and\s+/).every((part) => {
    const m = part.trim().match(/^\(\s*([a-z-]+)\s*:\s*([^)]+?)\s*\)$/);
    if (!m) return false;
    const [, feature, value] = m;
    const px = parseFloat(value);
    switch (feature) {
      case 'min-width': return v.width >= px;
      case 'max-width': return v.width <= px;
      case 'min-height': return v.height >= px;
      case 'max-height': return v.height <= px;
      case 'orientation': return value === (v.height >= v.width ? 'portrait' : 'landscape');
      case 'hover': return value === (v.phone ? 'none' : 'hover');
      case 'pointer': return value === (v.phone ? 'coarse' : 'fine');
      default: return false;
    }
  });
}

/** Globals node already has that must be the window's for the app. */
const REPLACED = [
  'window', 'self', 'document', 'navigator', 'location', 'history', 'localStorage', 'sessionStorage',
  'Event', 'EventTarget', 'CustomEvent', 'MessageEvent',
];

export interface Browser {
  window: DOMWindow;
  /** Failures reported since the last reset. */
  failures: string[];
  /** A fresh page at `url` in `viewport`: storage cleared, seeds fixed, failures emptied. */
  reset(url: string, viewport: Viewport): void;
  close(): void;
}

/** An error's stack, or whatever was thrown, as text. */
export const stackOf = (error: unknown) => (error instanceof Error ? error.stack ?? error.message : String(error));

export function installBrowser(): Browser {
  const failures: string[] = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => failures.push(`jsdom: ${stackOf(error)}`));
  const { window } = new JSDOM('<!doctype html><html lang="en"><head></head><body></body></html>', {
    url: 'http://localhost/',
    pretendToBeVisual: true,
    virtualConsole,
  });
  let viewport = DESKTOP;

  // What jsdom leaves out.
  window.matchMedia = (query: string) => ({
    matches: matches(query, viewport),
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  });
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
  }
  Object.assign(window, { ResizeObserver: Observer, IntersectionObserver: Observer });
  window.scrollTo = () => {};
  window.scrollBy = () => {};
  window.open = () => null;
  window.Element.prototype.scrollTo = () => {};
  window.Element.prototype.scrollIntoView = () => {};
  // Every canvas element is backed by one of the brawler's stand-ins: its size, its pixels and its context are that one's.
  const standIns = new WeakMap<object, StandIn>();
  const standIn = (element: object) => {
    let canvas = standIns.get(element);
    if (!canvas) standIns.set(element, (canvas = new Canvas()));
    return canvas;
  };
  Object.defineProperties(window.HTMLCanvasElement.prototype, {
    width: { configurable: true, get(this: object) { return standIn(this).width; }, set(this: object, value: number) { standIn(this).width = Number(value) || 0; } },
    height: { configurable: true, get(this: object) { return standIn(this).height; }, set(this: object, value: number) { standIn(this).height = Number(value) || 0; } },
    data: { configurable: true, get(this: object) { return standIn(this).data; } },
    getContext: { configurable: true, writable: true, value(this: object) { return standIn(this).getContext(); } },
  });
  window.HTMLMediaElement.prototype.play = () => Promise.resolve();
  window.HTMLMediaElement.prototype.pause = () => {};
  window.HTMLMediaElement.prototype.load = () => {};
  // A silent Web Audio: every node method exists and does nothing.
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), type: 'sine', buffer: null });
  class AudioContext {
    state = 'running';
    currentTime = 0;
    sampleRate = 44100;
    destination = node();
    createOscillator() { return node(); }
    createGain() { return node(); }
    createBiquadFilter() { return node(); }
    createBufferSource() { return node(); }
    createBuffer(_channels: number, length: number) { const data = new Float32Array(length); return { sampleRate: this.sampleRate, getChannelData: () => data }; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
  }
  Object.assign(window, { AudioContext });
  // The CSS namespace: escape as the spec writes it for the ids the app looks up, supports as a browser without the feature.
  const escape = (value: string) => String(value).replace(/([^\w-])/g, (c) => (/[\x00-\x1f\x7f]/.test(c) ? `\\${c.charCodeAt(0).toString(16)} ` : `\\${c}`)).replace(/^(\d)/, '\\3$1 ');
  Object.assign(window, { CSS: { escape, supports: () => false } });

  // Images load on the next tick, whether src is set as a property or by React as an attribute.
  const image = window.HTMLImageElement.prototype;
  const loaded = new WeakSet<HTMLImageElement>();
  const load = (img: HTMLImageElement) => {
    loaded.delete(img);
    window.setTimeout(() => {
      if (!img.getAttribute('src')) return;
      loaded.add(img);
      img.dispatchEvent(new window.Event('load'));
    }, 0);
  };
  const src = Object.getOwnPropertyDescriptor(image, 'src')!;
  Object.defineProperty(image, 'src', { ...src, set(this: HTMLImageElement, value: string) { src.set!.call(this, value); load(this); } });
  const setAttribute = window.Element.prototype.setAttribute;
  image.setAttribute = function (this: HTMLImageElement, name: string, value: string) {
    setAttribute.call(this, name, value);
    if (name === 'src') load(this);
  };
  for (const [key, value] of [['complete', true], ['naturalWidth', 1024], ['naturalHeight', 1024]] as const) {
    const own = Object.getOwnPropertyDescriptor(image, key)!;
    Object.defineProperty(image, key, { ...own, get(this: HTMLImageElement) { return loaded.has(this) ? value : own.get!.call(this); } });
  }
  image.decode = () => Promise.resolve();

  // The window's names become node's globals.
  for (const key of Object.getOwnPropertyNames(window)) {
    if (key in globalThis && !REPLACED.includes(key)) continue;
    Object.defineProperty(globalThis, key, {
      configurable: true,
      get: () => window[key as keyof DOMWindow],
      set: (value) => { (window as unknown as Record<string, unknown>)[key] = value; },
    });
  }

  process.on('unhandledRejection', (reason) => failures.push(`unhandled rejection: ${stackOf(reason)}`));
  Date.now = () => FIXED_NOW;

  return {
    window,
    failures,
    reset(url, next) {
      viewport = next;
      for (const [key, value] of [['innerWidth', next.width], ['innerHeight', next.height], ['outerWidth', next.width], ['outerHeight', next.height], ['devicePixelRatio', next.phone ? 3 : 1]] as const) {
        Object.defineProperty(window, key, { configurable: true, writable: true, value });
      }
      window.localStorage.clear();
      window.sessionStorage.clear();
      window.history.replaceState(null, '', url);
      Math.random = seededRandom(SEED);
      failures.length = 0;
    },
    close() {
      window.close();
    },
  };
}
