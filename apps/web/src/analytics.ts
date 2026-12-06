/**
 * Named events on top of Vercel's page views: what a visit did, not who made
 * it. Every event is listed here with its properties, so the list on the
 * privacy page and the code cannot disagree, and a property that is not in
 * the map does not typecheck.
 *
 * Two properties at most per event: that is the plan's cap, and a third is
 * dropped silently. Nothing here identifies a person; the properties are game
 * outcomes, issue numbers and file names.
 *
 * The Settings toggle is enforced twice. SiteAnalytics passes a beforeSend
 * that drops every event once the script has loaded, and this module's own
 * consent flag keeps an opted-out visit from queueing anything at all.
 */

import { track } from '@vercel/analytics/react';

export interface AnalyticsEvents {
  /** A match begins on the table. */
  match_start: { mode: 'solo' | 'pass' };
  /** The count is in. `rounds` is how many the match ran. */
  match_over: { winner: 'you' | 'house' | 'player' | 'tie'; rounds: number };
  /** The soul offer. `surface` names the machine; the table is the only one. */
  soul_offer: { action: 'shown' | 'signed' | 'declined'; surface: 'table' };
  /** HERO CORP's ad between matches. */
  ad_break: { surface: 'table' };
  /** An issue opened in the reader. */
  issue_open: { issue: number };
  /** The reading mode changed. */
  reader_mode: { mode: 'read' | 'scroll' };
  /** The reader popped out to its own window. */
  reader_popout: undefined;
  reader_fullscreen: undefined;
  /** A comic link opened from a wiki article. */
  wiki_comic_open: { spread: string; from: 'citation' | 'figure' | 'preview' | 'lightbox' | 'guide' | 'sheet' };
  /** The gallery's Share button, by article. */
  wiki_art_share: { article: string };
  /** A download started. */
  download_click: { file: string };
  /** The error boundary caught a render error. */
  app_error: { message: string };
}

let consent = true;

/** Mirrors the Settings toggle; SiteAnalytics keeps it current. */
export function setAnalyticsConsent(enabled: boolean) {
  consent = enabled;
}

type Args<K extends keyof AnalyticsEvents> = AnalyticsEvents[K] extends undefined ? [] : [AnalyticsEvents[K]];

export function trackEvent<K extends keyof AnalyticsEvents>(name: K, ...args: Args<K>) {
  if (!consent) return;
  try {
    track(name, args[0] as Record<string, string | number> | undefined);
  } catch {
    // Analytics never breaks the page.
  }
}
