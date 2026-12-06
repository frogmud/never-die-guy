import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { CHROME_AWAY_CLASS, chromeAway } from '../../utils/installed';

/**
 * The installed phone's bars leave while the page is read down and return on
 * the way back up (creator, November 22, 2026: as Books and the Wikipedia app
 * do, for the installed layout only). The word is a class on the root, so the
 * top bar, the tabs and an article's bar all read it and move together. A new
 * page starts with the bars in place.
 */
export function useChromeAway(on: boolean) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    let last = window.scrollY;
    let away = false;
    const scrolled = () => {
      const y = Math.max(0, window.scrollY);
      const next = chromeAway(away, y, last);
      last = y;
      if (next !== away) { away = next; root.classList.toggle(CHROME_AWAY_CLASS, away); }
    };
    window.addEventListener('scroll', scrolled, { passive: true });
    return () => { window.removeEventListener('scroll', scrolled); root.classList.remove(CHROME_AWAY_CLASS); };
  }, [on, pathname]);
}
