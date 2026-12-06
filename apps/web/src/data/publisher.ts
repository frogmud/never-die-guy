/**
 * Who publishes NEVER DIE GUY: one record for the legal name, the trade name
 * and the mark, read by the footer, About, the download page and the offline
 * build, so the company is spelled one way everywhere a visitor could look
 * for it. The creator's credit (K.M. Prendergast) stays in About; this is the
 * company behind the mark (October 17, 2026).
 *
 * NEVER DIE GUY
 */

export const PUBLISHER = {
  /** The legal name, as on the trademark application. */
  legalName: 'Kevin Grzejka Design LLC',
  /** The name the company does business as. */
  tradeName: 'kev.studio',
  url: 'https://kev.studio',
  /** The mark, and the application it is filed under. */
  mark: 'NEVER DIE GUY',
  serial: '99074782',
  email: 'kevin@neverdieguy.com',
  site: 'https://neverdieguy.com',
  /** The year on the copyright line. Bump by hand when a new year's release goes out. */
  copyrightYear: 2026,
} as const;

/** The copyright line, as the footer and the offline build print it. */
export const copyrightLine = (): string => `© ${PUBLISHER.copyrightYear} ${PUBLISHER.legalName}`;
