/**
 * The ledger: what a page adds to the window and the document.
 *
 * Wraps the window's and the document's `addEventListener`, `setInterval`,
 * `requestAnimationFrame` and the observers the harness defines, so a test
 * can take a snapshot before a mount and, after the unmount, list every
 * listener still registered, every interval still running and every
 * observer still observing. A page that leaks a keydown listener rolls the
 * dice twice after the third visit; a leaked interval ticks for the rest of
 * the session. Each leak names the stack it was added from.
 *
 * Shared by the web app's robustness test and HERO CORP's pages test.
 *
 * NEVER DIE GUY
 */
import type { Browser } from './dom.ts';

export interface Ledger {
  /** Listeners by target, type, phase and function; the count registered and where the last one came from. */
  listeners: Map<string, { count: number; from: string }>;
  intervals: Set<number>;
  observers: { kind: string; observing: number; disconnected: boolean }[];
  frames: number;
}

/** Three frames of the caller's stack, past the ledger's own. */
function caller(): string {
  const lines = (new Error().stack ?? '').split('\n').slice(3, 6).map((l) => l.trim().replace(/^at /, '').replace(/\(?file:\/\/[^)]*\/(node_modules\/[^)]*|apps\/[^)]*)\)?/, '$1'));
  return lines.join(' < ');
}

/** Wraps the window's and the document's adders so every mount can be reconciled against its unmount. */
export function installLedger(browser: Browser): Ledger {
  const { window } = browser;
  const ledger: Ledger = { listeners: new Map(), intervals: new Set(), observers: [], frames: 0 };
  const keyOf = (target: string, type: string, listener: unknown, options: unknown) => {
    const capture = typeof options === 'boolean' ? options : !!(options as { capture?: boolean } | undefined)?.capture;
    return `${target} ${type} ${capture ? 'capture' : 'bubble'} ${String(listener).replace(/\s+/g, ' ').slice(0, 80)}`;
  };
  for (const [name, target] of [['window', window], ['document', window.document]] as const) {
    const add = target.addEventListener.bind(target);
    const remove = target.removeEventListener.bind(target);
    target.addEventListener = ((type: string, listener: unknown, options?: unknown) => {
      // A one-shot listener removes itself.
      if (!(options as { once?: boolean } | undefined)?.once) {
        const key = keyOf(name, type, listener, options);
        const entry = ledger.listeners.get(key) ?? { count: 0, from: '' };
        ledger.listeners.set(key, { count: entry.count + 1, from: caller() });
      }
      return add(type, listener as never, options as never);
    }) as typeof target.addEventListener;
    target.removeEventListener = ((type: string, listener: unknown, options?: unknown) => {
      const key = keyOf(name, type, listener, options);
      const entry = ledger.listeners.get(key);
      if (entry) { if (entry.count <= 1) ledger.listeners.delete(key); else entry.count--; }
      return remove(type, listener as never, options as never);
    }) as typeof target.removeEventListener;
  }
  // Only `window.setInterval` is counted: a bare `setInterval` reaches node's own timers, which
  // dom.ts leaves in place, so an interval set that way (ReaderWindow.tsx) is outside this ledger.
  const setInterval = window.setInterval.bind(window);
  const clearInterval = window.clearInterval.bind(window);
  window.setInterval = ((...args: Parameters<typeof window.setInterval>) => { const id = setInterval(...args); ledger.intervals.add(id as number); return id; }) as typeof window.setInterval;
  window.clearInterval = ((id?: number) => { if (id !== undefined) ledger.intervals.delete(id); return clearInterval(id); }) as typeof window.clearInterval;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = ((cb: FrameRequestCallback) => { ledger.frames++; return raf(cb); }) as typeof window.requestAnimationFrame;
  for (const kind of ['ResizeObserver', 'IntersectionObserver', 'MutationObserver'] as const) {
    const Base = (window as unknown as Record<string, new (...args: never[]) => { observe(...a: unknown[]): void; unobserve?(...a: unknown[]): void; disconnect(): void }>)[kind];
    if (!Base) continue;
    const Counted = class extends Base {
      private record = { kind, observing: 0, disconnected: false };
      constructor(...args: never[]) { super(...args); ledger.observers.push(this.record); }
      observe(...a: unknown[]) { this.record.observing++; this.record.disconnected = false; return super.observe(...a); }
      unobserve(...a: unknown[]) { this.record.observing = Math.max(0, this.record.observing - 1); return super.unobserve?.(...a); }
      disconnect() { this.record.disconnected = true; this.record.observing = 0; return super.disconnect(); }
    };
    (window as unknown as Record<string, unknown>)[kind] = Counted;
    // The window's names are node's globals through the harness; the class must be the same object there.
    Object.defineProperty(globalThis, kind, { configurable: true, get: () => Counted });
  }
  return ledger;
}

export type Snapshot = { listeners: Map<string, number>; intervals: Set<number>; observers: number };
export const snapshot = (ledger: Ledger): Snapshot => ({ listeners: new Map([...ledger.listeners].map(([k, v]) => [k, v.count])), intervals: new Set(ledger.intervals), observers: ledger.observers.length });

/**
 * React registers `selectionchange` on the document once, for the life of
 * the document, the first time a root renders a text field; it is React's,
 * not the page's.
 */
const REACT_OWN = /^document selectionchange bubble/;
/** jsdom's selector engine (nwsapi) registers mouseover and mouseout on the document the first time a selector needs them; the harness's, not the page's. */
const JSDOM_OWN = /nwsapi/;

/** What a mount left behind: listeners still registered, intervals still running, observers still observing. */
export function leaksOf(ledger: Ledger, before: Snapshot): string[] {
  const leaks: string[] = [];
  for (const [key, { count, from }] of ledger.listeners) {
    const had = before.listeners.get(key) ?? 0;
    if (count > had && !REACT_OWN.test(key) && !JSDOM_OWN.test(from)) leaks.push(`${key.split(' ').slice(0, 3).join(' ')} listener (${count - had} left), added at ${from}`);
  }
  for (const id of ledger.intervals) if (!before.intervals.has(id)) leaks.push(`interval ${id} still running`);
  for (const o of ledger.observers.slice(before.observers)) if (o.observing > 0 && !o.disconnected) leaks.push(`${o.kind} never disconnected`);
  return leaks;
}

