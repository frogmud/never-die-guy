/**
 * The srcset for a wiki picture that has a full-resolution sibling: the
 * 1200 px file the article shows and the file at the resolution it was drawn
 * (prepare-full-art.mjs), with the width the stylesheet gives each place
 * (comic-wiki.css, approximate), so a dense screen can ask for the sharper
 * file where the slot is wide enough. A picture without a full tier gets no
 * srcset and the browser takes `src` as before.
 */
export function artSrcSet(image: string, width?: number, full?: string, fullWidth?: number): string | undefined {
  if (!full || !fullWidth || !width || fullWidth <= width) return undefined;
  return `${image} ${width}w, ${full} ${fullWidth}w`;
}

/**
 * On a phone every slot is the viewport less the shell's two 20 px gutters,
 * and the hint says so: at `100vw` a 402 px screen at 3x asked for 1206 px,
 * six more than the 1200 px file, and took the full tier for every picture
 * (780 KB on average against 280; November 12, 2026).
 */
const PHONE_SLOT = 'calc(100vw - 40px)';
/** The infobox lead: 240 px of the 280 px column on a desktop, the column on a phone. */
export const INFOBOX_SIZES = `(max-width: 800px) ${PHONE_SLOT}, 240px`;
/** The same lead when it is taller than it is wide: a phone shows it whole at the desktop's 240 px, not across the column. */
export const INFOBOX_TALL_SIZES = '240px';
/** A figure floated beside the prose: about 288 px, up to 400 on a phone. */
export const PANEL_SIZES = `(max-width: 800px) min(${PHONE_SLOT}, 400px), 288px`;
/** A cell of the gallery grid at the end of an article. */
export const GALLERY_SIZES = `(max-width: 800px) ${PHONE_SLOT}, 420px`;
/** A picture table's first column: 264 px on a desktop, the article's width on a phone. */
export const PICTURE_TABLE_SIZES = `(max-width: 800px) ${PHONE_SLOT}, 264px`;
/** The same column in a table of headshots alone: 128 px, and 96 px beside the words on a phone. */
export const PICTURE_FACE_SIZES = '(max-width: 800px) 96px, 128px';
/** An equipment detail beside its caption. */
export const EQUIPMENT_SIZES = '(max-width: 600px) 300px, 200px';
