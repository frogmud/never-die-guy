import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@neverdieguy/ui';
import OpenInNewSharp from '@mui/icons-material/OpenInNewSharp';
import { HANDOFF_KEY, READER_CHANNEL, WINDOW_ANSWER_MS, WINDOW_POLL_MS, parseReaderWindowMessage, resumesHandOff, tabHears, windowAnswer, type ReaderWindowMessage } from './reader-state';

/** What the window said as it went, if it said anything: its place and its bookmarks. */
export interface WindowWord { place?: string; bookmarks?: string[] }

function openChannel(): BroadcastChannel | null {
  try { return typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(READER_CHANNEL); } catch { return null; }
}
function handedOffAt() { try { return sessionStorage.getItem(HANDOFF_KEY); } catch { return null; } }
function keepHandOff(at: string | null) {
  try { if (at) sessionStorage.setItem(HANDOFF_KEY, at); else sessionStorage.removeItem(HANDOFF_KEY); } catch {}
}

/**
 * The reader's side of the hand-off (see READER_CHANNEL in reader-state).
 *
 * In the reader window (`standalone`) it answers the channel: where it is, and
 * closing when a tab asks for the book back, and it says where it was whenever
 * it goes. `leaveWindow` is its Return to website: with a tab waiting, the
 * book goes back to that tab and the window closes. In a reader tab it holds
 * `away` from the moment the tab opens a window until the book comes back:
 * Return here, the window's Return to website, or the window closed by the
 * reader. `onReturn` then carries on from what the window said.
 */
export function useReaderWindow({ standalone, requested, place, bookmarks, onReturn }: {
  standalone: boolean;
  /** The spread in the address this page opened at. */
  requested: string | null;
  place: string;
  bookmarks: string[];
  onReturn: (word: WindowWord) => void;
}) {
  const now = useRef({ place, bookmarks, onReturn });
  now.current = { place, bookmarks, onReturn };

  // A reload of the page that handed off starts away and asks whether the
  // window is still there; no answer in time and it reads here after all.
  const [away, setAway] = useState(() => !standalone && typeof BroadcastChannel !== 'undefined' && resumesHandOff(handedOffAt(), requested));
  const awayRef = useRef(away);
  const channel = useRef<BroadcastChannel | null>(null);
  const handle = useRef<Window | null>(null);
  const returning = useRef(false);
  const word = useRef<WindowWord>({});
  const probe = useRef<ReturnType<typeof setTimeout>>(undefined);
  const answer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The window's own line, and whether a tab is holding the panel for it.
  const windowLine = useRef<BroadcastChannel | null>(null);
  const waitedOn = useRef(false);

  const resume = useCallback(() => {
    if (!awayRef.current) return;
    // Asked to come back, a window that did not close itself is closed
    // through its handle. One opened by an earlier page has none.
    if (returning.current) { try { handle.current?.close(); } catch {} }
    awayRef.current = false;
    returning.current = false;
    handle.current = null;
    clearTimeout(probe.current);
    clearTimeout(answer.current);
    keepHandOff(null);
    const told = word.current;
    word.current = {};
    setAway(false);
    now.current.onReturn(told);
  }, []);

  // The window: answer, and say where the book was as it goes, whether it is
  // closing or the reader is leaving it for the website.
  useEffect(() => {
    if (!standalone) return;
    const line = openChannel();
    if (!line) return;
    windowLine.current = line;
    const say = (message: ReaderWindowMessage) => { try { line.postMessage(message); } catch {} };
    const going = () => say({ type: 'closing', place: now.current.place, bookmarks: now.current.bookmarks });
    const hear = (event: MessageEvent) => {
      const message = parseReaderWindowMessage(event.data);
      const answer = message && windowAnswer(message, now.current.place, now.current.bookmarks);
      if (!answer) return;
      if (answer.waitedOn !== undefined) waitedOn.current = answer.waitedOn;
      if (answer.reply) say(answer.reply);
      // A window a script or a link opened may close itself.
      if (answer.close) window.close();
    };
    line.addEventListener('message', hear);
    window.addEventListener('pagehide', going);
    // Opened: a tab holding the panel for the book answers that it is waiting.
    say({ type: 'here', place: now.current.place });
    return () => {
      window.removeEventListener('pagehide', going);
      going();
      line.removeEventListener('message', hear);
      line.close();
      windowLine.current = null;
      waitedOn.current = false;
    };
  }, [standalone]);

  // The tab: listen while the book is away, and ask after a reload.
  useEffect(() => {
    if (standalone) return;
    const line = openChannel();
    channel.current = line;
    const hear = (event: MessageEvent) => {
      const message = parseReaderWindowMessage(event.data);
      if (!message || !awayRef.current) return;
      if (message.type === 'closing' || message.type === 'back') word.current = { place: message.place, bookmarks: message.bookmarks };
      const next = tabHears(message, { handle: !handle.current ? 'none' : handle.current.closed ? 'closed' : 'open', returning: returning.current });
      if (next === 'stay') {
        clearTimeout(probe.current);
        line?.postMessage({ type: 'waiting' } satisfies ReaderWindowMessage);
      }
      if (next === 'resume') resume();
    };
    // A tab that stops waiting without the book (it closes, reloads, or leaves
    // the reader) tells the window, whose Return to website then goes to the
    // website again instead of closing.
    const release = () => { if (awayRef.current) { try { line?.postMessage({ type: 'released' } satisfies ReaderWindowMessage); } catch {} } };
    line?.addEventListener('message', hear);
    window.addEventListener('pagehide', release);
    if (awayRef.current && line) {
      line.postMessage({ type: 'where' } satisfies ReaderWindowMessage);
      probe.current = setTimeout(resume, WINDOW_ANSWER_MS);
    }
    return () => {
      window.removeEventListener('pagehide', release);
      release();
      line?.removeEventListener('message', hear);
      line?.close();
      channel.current = null;
      clearTimeout(probe.current);
      clearTimeout(answer.current);
      // Leaving the reader within the site ends this tab's hand-off: the
      // reader it comes back to reads here. A reload never gets here.
      if (awayRef.current) keepHandOff(null);
    };
  }, [standalone, resume]);

  // The handle is the one sure sign that a window this tab opened has closed.
  useEffect(() => {
    if (!away) return;
    const poll = setInterval(() => { if (handle.current?.closed) resume(); }, WINDOW_POLL_MS);
    return () => clearInterval(poll);
  }, [away, resume]);

  /** The book went to a window from here: its handle, or null when the browser opened a tab instead. */
  const handOff = useCallback((popup: Window | null, at: string) => {
    handle.current = popup;
    word.current = {};
    returning.current = false;
    awayRef.current = true;
    keepHandOff(at);
    setAway(true);
  }, []);

  /** Return here: ask the window for its place and to close, and carry on here either way. */
  const returnHere = useCallback(() => {
    if (!awayRef.current || returning.current) return;
    returning.current = true;
    const line = channel.current;
    line?.postMessage({ type: 'return' } satisfies ReaderWindowMessage);
    // The window's answer resumes at once; without one, the stored place stands in for its word.
    answer.current = setTimeout(resume, line ? WINDOW_ANSWER_MS : 0);
  }, [resume]);

  /**
   * The window's Return to website. With a tab waiting, the book goes back to
   * it and the window closes; true when it did. False when no tab is waiting,
   * or when the browser keeps the window open: the link then goes to the
   * website in this window, as it always has.
   */
  const leaveWindow = useCallback(() => {
    const line = windowLine.current;
    if (!line || !waitedOn.current) return false;
    try { line.postMessage({ type: 'back', place: now.current.place, bookmarks: now.current.bookmarks } satisfies ReaderWindowMessage); } catch { return false; }
    window.close();
    return window.closed;
  }, []);

  return { away, handOff, returnHere, leaveWindow };
}

/** Where the stage stood while the book is in its own window. The words are the creator's. */
export function ElsewherePanel({ onReturn }: { onReturn: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  // Focus waits on the way back, so Enter brings the book home. It does not
  // raise this window over the one the reader just opened.
  useEffect(() => { panel.current?.querySelector('button')?.focus({ preventScroll: true }); }, []);
  return (
    <div ref={panel} className="book-elsewhere">
      <OpenInNewSharp aria-hidden="true" />
      <p>This is in a separate window</p>
      <Button variant="contained" onClick={onReturn}>Return here</Button>
    </div>
  );
}
