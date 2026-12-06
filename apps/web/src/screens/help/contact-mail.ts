/**
 * The contact form's mail link. Help has no server behind it: the form opens
 * the reader's own mail with a draft to the address below, and nothing is
 * stored or sent from here. The link is built in this module, not in the
 * component, so a test can read the exact string (September 30, 2026, ahead
 * of BETA-04) without a form, a browser or a mail client.
 *
 * NEVER DIE GUY
 */

export const CONTACT = 'kevin@neverdieguy.com';

/** What the subject reads when the reader leaves it empty. */
export const DEFAULT_SUBJECT = 'Never Die Guy';

export type ContactDraft = { name: string; subject: string; message: string };

/**
 * Half of an emoji (a lone surrogate, left by a paste or a cut) made
 * `encodeURIComponent` throw, so the button did nothing. Each half becomes
 * U+FFFD, the replacement character, and a whole pair is left alone: the rule
 * of `String.prototype.toWellFormed`, written out because the build still
 * runs on browsers without that method (Safari before 16.4, Chrome before 111).
 */
export function wellFormed(text: string): string {
  return text.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (unit) => (unit.length === 2 ? unit : '\uFFFD'));
}

/**
 * The draft as a `mailto:` link. The message comes first and the name, when
 * given, signs it after a blank line; each part is trimmed. Both fields go
 * through `encodeURIComponent`, so a line break, `&`, `?`, `#` or `+` in the
 * text stays text and cannot end the field or the link.
 */
export function contactMailto({ name, subject, message }: ContactDraft): string {
  const body = `${message.trim()}${name.trim() ? `\n\n${name.trim()}` : ''}`;
  return `mailto:${CONTACT}?subject=${encodeURIComponent(wellFormed(subject.trim() || DEFAULT_SUBJECT))}&body=${encodeURIComponent(wellFormed(body))}`;
}
