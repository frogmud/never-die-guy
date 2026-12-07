/**
 * Where a step lands in the article's gallery. The set wraps: forward from
 * the last picture is the first, back from the first is the last (creator,
 * September 26, 2026). Galleries only; the reader keeps its own ends.
 */
export const wrapIndex = (at: number, by: number, count: number): number =>
  count > 0 ? (((at + by) % count) + count) % count : 0;

/**
 * A key the gallery no longer has, and the picture its links open now. The
 * headshot left the gallery on December 6, 2026 (the creator: its thumbnail
 * was the portrait's twin), so a shared ?art=headshot opens the portrait.
 */
const MOVED_ART = new Map([['headshot', 'portrait']]);

/**
 * The picture a shared link names: `?art=<key>` (the item's key, stable as
 * the set grows) or the index links written before October 2026 carry.
 * A key that moved opens the picture it moved to. Anything else, or a key
 * the article no longer has, opens nothing.
 */
export function resolveArt(param: string | null, keys: string[]): number | null {
  if (param === null || param === '') return null;
  const at = keys.indexOf(param);
  if (at >= 0) return at;
  const moved = MOVED_ART.get(param);
  if (moved !== undefined && keys.includes(moved)) return keys.indexOf(moved);
  if (/^\d+$/.test(param)) {
    const n = Number(param);
    return n < keys.length ? n : null;
  }
  return null;
}

/** The line under the title: its place in the set, the issue, the pages, and a note where the set has one. */
export function lightboxSubtitle(at: number, count: number, issue?: number, pages?: string, note?: string): string {
  const parts = [`${at + 1} of ${count}`];
  if (issue) parts.push(`Issue ${issue}`);
  if (pages) parts.push(`${pages.includes('–') ? 'Pages' : 'Page'} ${pages}`);
  if (note) parts.push(note);
  return parts.join(' · ');
}

/**
 * Whether the stage draws a picture larger than the article's file has
 * pixels for, so the full tier is worth its bytes (780 KB on average against
 * 280). A landscape picture on a phone is not: 1200 px across already fills
 * a 402 px screen at 3x. A picture of unknown size keeps the old rule and
 * takes the full tier on any dense screen.
 */
export function needsFullTier(picture: { width?: number; height?: number }, stage: { width: number; height: number }, density: number): boolean {
  if (!picture.width || !picture.height || !stage.width || !stage.height) return true;
  const shown = Math.min(stage.width / picture.width, stage.height / picture.height);
  return shown * density > 1.05;
}
