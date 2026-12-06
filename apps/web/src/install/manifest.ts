/**
 * The web manifest: what a browser needs to install the site.
 *
 * `plugin.ts` writes this as `/manifest.webmanifest` at build time. The
 * icons are cut from the company skull by `scripts/install/icons.py` and
 * committed under `public/icons/`.
 *
 * NEVER DIE GUY
 */
import { PUBLISHER } from '../data/publisher.ts';

/**
 * PLACEHOLDER. The name under the icon is the creator's to give. Until he
 * does it is the mark, as `index.html` titles the site. About 12 characters
 * fit under an icon on a phone.
 */
export const NAME_UNDER_ICON_PLACEHOLDER: string = PUBLISHER.mark;

export const MANIFEST_PATH = '/manifest.webmanifest';
export const TOUCH_ICON = '/icons/apple-touch-icon.png';

/** The installable icons. Each is the skull inside the maskable safe zone on a full ground, so one file serves both purposes. */
export const ICON_SIZES = [192, 512] as const;

export interface ManifestColours { ground: string }

export function webManifest({ ground }: ManifestColours) {
  return {
    id: '/',
    name: PUBLISHER.mark,
    short_name: NAME_UNDER_ICON_PLACEHOLDER,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: ground,
    theme_color: ground,
    icons: ICON_SIZES.flatMap((size) => (['any', 'maskable'] as const).map((purpose) => ({
      src: `/icons/icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: 'image/png',
      purpose,
    }))),
  };
}
