import type { ReactNode } from 'react';
import { ArtworkPlaceholder } from '@neverdieguy/ui';
import equipment from '../../../../../../content/wiki/equipment.json';
import type { Spread } from '../../../../../../content/wiki/types';
import { READER_WINDOW, pagesLabel, readerWindowHref } from './citations';
import { WikiImage } from './WikiImage';
import { EQUIPMENT_SIZES, artSrcSet } from './art-srcset';
import { useLightboxOpen } from './WikiLightbox';

interface Slot {
  id: string;
  /** What the slot shows, as the placeholder names it: "Keith's top hat". */
  subject: string;
  /** Reader spread id; the slot opens the scene whether or not it has art yet. */
  sourceSpread?: string;
  /** A packaged image under apps/web/public, with its pixel size for layout. */
  image?: string;
  width?: number;
  height?: number;
  /** The detail at its master size (prepare-full-art.mjs), for the gallery and dense screens. */
  full?: string;
  fullWidth?: number;
  fullHeight?: number;
}
interface Entry { article: string; assets: Slot[] }

const entries = equipment.articles as Entry[];

/** The article's equipment slots, in reading order, for the gallery's set. */
export const equipmentSlots = (route: string): Slot[] => entries.find(e => e.article === route)?.assets ?? [];

/**
 * The Equipment section as the character wikis set it out: one row per item,
 * its art beside its caption, the caption's bold name carrying the item.
 * The paragraphs come from the Markdown; equipment.json adds one slot per
 * paragraph in reading order. A slot with a packaged image shows it; a slot
 * without one shows the shared placeholder naming the subject and its page,
 * so an empty slot is easy to find and fill. A picture opens the article's
 * gallery (creator, September 26: the same lightbox as every other picture,
 * not the comic); a line under the caption opens the scene in the named
 * reader window. content.test.mjs holds the slot count to the paragraph
 * count, so a mismatch fails the build instead of hiding the row.
 */
export function EquipmentDetails({ article, section, captions, cover, spreads }: {
  article: string;
  section?: string;
  captions: ReactNode[];
  /** The article's portrait; cover art is never repeated as a detail. */
  cover?: string;
  spreads: Spread[];
}) {
  const openArt = useLightboxOpen();
  const entry = section === equipment.section ? entries.find(e => e.article === article) : undefined;
  if (!entry || captions.length !== entry.assets.length) return <>{captions}</>;
  return <div className="equipment-details">
    {/* The section's first anchor, kept as an alias for links made before it was retitled. */}
    <span id="observed-equipment" aria-hidden="true" />
    {entry.assets.map((asset, i) => {
      const spread = spreads.find(s => s.id === asset.sourceSpread);
      const image = asset.image && asset.image !== cover ? asset.image : undefined;
      const art = image
        ? <WikiImage src={image} alt={asset.subject} width={asset.width} height={asset.height} srcSet={artSrcSet(image, asset.width, asset.full, asset.fullWidth)} sizes={EQUIPMENT_SIZES} />
        : <ArtworkPlaceholder label={asset.subject} eyebrow={spread ? pagesLabel(spread) : undefined} />;
      const className = image ? 'equipment-item__art equipment-item__art--image' : 'equipment-item__art';
      return <figure key={asset.id} className="equipment-item">
        {image
          ? <button type="button" className={`${className} artwork-open`} onClick={() => openArt(image)} aria-label={`Enlarge artwork: ${asset.subject}`}>{art}</button>
          : <div className={className}>{art}</div>}
        <figcaption>
          {captions[i]}
          {asset.sourceSpread && spread && (
            <a className="equipment-item__comic" href={readerWindowHref(`/read?spread=${asset.sourceSpread}`)} target={READER_WINDOW}
              aria-label={`View ${asset.subject} in the comic`}>In the comic, {pagesLabel(spread).toLowerCase()}</a>
          )}
        </figcaption>
      </figure>;
    })}
  </div>;
}
