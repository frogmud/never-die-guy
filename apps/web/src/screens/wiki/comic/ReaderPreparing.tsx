import { useCallback, useRef, useState } from 'react';
import './reader-preparing.css';

export type PreparingState = { issue: number; done: number; total: number };

/**
 * The one "Preparing Issue" flow, shared by the shelf and the reader.
 *
 * `prepare` runs a warm function behind the overlay, reporting its progress,
 * and never throws: it resolves true when the warm finished and this run is
 * still the current one, false when the warm failed or was superseded. The
 * overlay is cleared either way, so a failed route chunk or preload can never
 * strand the page behind it.
 */
export function usePreparing(initial: PreparingState | null | (() => PreparingState | null) = null) {
  const [preparing, setPreparing] = useState<PreparingState | null>(initial);
  const token = useRef(0);
  const prepare = useCallback(async (
    issue: number,
    warm: (report: (done: number, total: number) => void) => Promise<unknown>
  ): Promise<boolean> => {
    const run = ++token.current;
    setPreparing({ issue, done: 0, total: 0 });
    let completed = false;
    try {
      await warm((done, total) => {
        if (token.current === run) setPreparing({ issue, done, total });
      });
      completed = true;
    } catch {}
    if (token.current !== run) return false;
    setPreparing(null);
    return completed;
  }, []);
  return { preparing, prepare };
}

/** `page` covers the whole viewport (the shelf); without it, the nearest positioned ancestor (the reader). */
export function PreparingOverlay({ preparing, page = false }: { preparing: PreparingState; page?: boolean }) {
  return (
    <div className={`book-preparing${page ? ' book-preparing--page' : ''}`} role="status" aria-live="polite">
      <strong>Preparing Issue {preparing.issue}</strong>
      <span>{preparing.total > 1 ? `${preparing.done} of ${preparing.total} opening pages` : 'Loading pages'}</span>
      <span className="book-preparing__track" aria-hidden="true">
        <span style={{ width: preparing.total ? `${preparing.done / preparing.total * 100}%` : '12%' }} />
      </span>
    </div>
  );
}
