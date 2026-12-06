/**
 * Keeps keyboard focus inside a machine. The button that had focus often
 * unmounts under it (the attract screen gives way to the machine, Roll to
 * Bank and Press, Next to the house's turn), and the browser drops focus to
 * the page: the next Tab starts again from the site's logo and a screen
 * reader loses its place. When that happens the machine takes focus back,
 * without scrolling and without a ring, since it is a container and not a
 * control. The game keys work the same from there: it is not a button, so
 * Space and Enter still reach `useGameKeys`.
 *
 * `step` changes with every decision; the check runs after the children's
 * effects, so a button that focuses itself on mount (Next, Resume) wins.
 *
 * NEVER DIE GUY
 */

import { useEffect, useRef } from 'react';

export function useFocusHome<T extends HTMLElement>(step: string) {
  const home = useRef<T>(null);
  useEffect(() => {
    const active = document.activeElement;
    if (active && active !== document.body) return;
    home.current?.focus({ preventScroll: true });
  }, [step]);
  return home;
}
