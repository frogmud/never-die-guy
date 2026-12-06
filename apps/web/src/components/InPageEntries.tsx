/**
 * A link to a place on the page (`href="#notes"`: an article's notes and
 * references, their marks, a Contents list on a desk, the dev blog's years)
 * is the browser's own navigation: it pushes a history entry the router never
 * sees, with no state. The router numbers its entries (`idx`), and that
 * number is what tells the installed chrome whether Back has somewhere to go
 * (utils/installed.ts, canGoBack) and what the router's next entry counts
 * from. After such a link the chrome lost its Back, and the next page was
 * numbered as if it were the second (November 23, 2026 review).
 *
 * So the entry is numbered here, as the citation sheet numbers its own: when
 * the hash changes and the new entry carries no state, it takes the last
 * entry's state one step on (stepEntry). The browser's own jump, its scroll,
 * its `:target` and its focus, are left as they are. Mounted once inside the
 * router, beside ScrollMemory. Renders nothing.
 *
 * Unlike the sheet, the entry does not take the router's key with it. The
 * key is the name ScrollMemory files a place under, and the sheet shares the
 * article's on purpose, but a jump is a place of its own: sharing the key,
 * Back or Forward onto the jump landed where the reader was before it
 * (December 5, 2026 review). Without one the router names the entry
 * `default` both times it shows it, on the jump and on a return, so the
 * memory files it by its address and hash (entryKey), as it does a first
 * entry.
 *
 * NEVER DIE GUY
 */
import { useEffect } from 'react';
import { stepEntry } from '../utils/installed';

export function InPageEntries() {
  useEffect(() => {
    // The state of the entry showing, read again whenever it can have
    // changed by a route the router took (ScrollMemory sees those; this does
    // not need to) or by the browser's own Back and Forward. A fragment
    // navigation fires popstate too, already on its own entry with no state,
    // so an entry with none is never taken for the one showing.
    let showing: unknown = window.history.state;
    const note = () => { if (window.history.state != null) showing = window.history.state; };
    const numbered = () => {
      if (window.history.state == null) {
        const { key: _shared, ...entry } = stepEntry(showing);
        try { window.history.replaceState(entry, ''); } catch { /* a history that refuses: Back hides, as before */ }
      }
      showing = window.history.state;
    };
    document.addEventListener('click', note, true);
    window.addEventListener('popstate', note);
    window.addEventListener('hashchange', numbered);
    return () => {
      document.removeEventListener('click', note, true);
      window.removeEventListener('popstate', note);
      window.removeEventListener('hashchange', numbered);
    };
  }, []);
  return null;
}
