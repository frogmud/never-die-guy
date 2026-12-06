/**
 * Analytics for the standalone build: none. vite.offline.config.ts aliases
 * '@vercel/analytics/react' here, so `analytics.ts` and anything that reads
 * it compile unchanged and nothing in the file phones home (October 17, 2026).
 *
 * NEVER DIE GUY
 */

export type BeforeSend = (event: unknown) => unknown;

/** A named event, dropped. */
export function track(_name: string, _properties?: Record<string, string | number | boolean | null>): void {}

/** The page-view script, never mounted. */
export function Analytics(_props: { beforeSend?: BeforeSend }): null {
  return null;
}
