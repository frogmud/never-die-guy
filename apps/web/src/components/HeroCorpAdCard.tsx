/**
 * An ad on a break, as a printed piece.
 *
 * Until November 19, 2026 every ad was one card: the skull, a label, a
 * headline, a paragraph, small print. The creator asked for each advertiser
 * to be its own piece, as if somebody had designed the cabinet, printed the
 * ads and put it on the floor. An ad names its look (`AdLook` in
 * `data/hero-corp-ads.ts`) and this file draws it:
 *
 * - `notice`, the company's memo. The card as it was.
 * - `bill`, the Dying Saucer's fight bill: yellow stock, black ink, the
 *   headline as big as the sheet is wide, the stands under it, the venue in
 *   a bar at the foot.
 * - `poster`, HERO CORP recruiting: white paper, a photo cropped a little
 *   wrong, the line in the company's clean type.
 * - `billboard`, the dice game's: a framed board on two posts, the game's
 *   wordmark and its line in the cabinet's pixel face on the dark half, the
 *   picture on the other, the small print posted between the posts.
 *
 * They are different sheets on purpose: a different stock, a different
 * face for the big line (the pixel face, the UI face, the mono), the picture
 * in a different place. Type is sized against the sheet (container units),
 * so a phone's ad is the same print, smaller.
 *
 * The picture is handed in (`art`), never looked up here: the pictures are
 * the wiki's, and no machine carries them today (the battle did, until it
 * left the repository on December 5, 2026, and B's Hits' counter ad and the
 * coupon's strip went with it). Without one a look is drawn in type alone,
 * which is what the dice table, the download and the settings page show.
 *
 * What the break adds to an ad, the player's figures and the company's
 * spokesman, is not the advertiser's, so on a printed piece it sits on a
 * slip under the sheet. The notice keeps both inside, as it always did.
 *
 * NEVER DIE GUY
 */

import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { tokens } from '../theme';
import type { HeroCorpAd } from '../data/hero-corp-ads';
// Imported, not an absolute /logos/ path, so the standalone game build can
// inline it and open from a file:// URL.
import skullDome from '../assets/ndg-skull-dome.svg';
// The game's wordmark, the same bundled file the download's shell wears.
import wordmark from '../assets/never-die-guy-horizontal-tm-white.svg';

export interface AdPresenter {
  name: string;
  title: string;
  /** What they say about this ad. */
  line?: string;
}

/** A picture for an ad: a file the app already serves, and how this ad crops it. */
export interface AdArt {
  src: string;
  /**
   * `ink` is one of the creator's drawings, black on white: a bill prints it
   * on its stock. `sprite` has its own colours and is shown as it is.
   */
  kind: 'ink' | 'sprite';
  /** Where the crop sits in its window, as a CSS position. */
  position?: string;
  /** How far the picture is blown up: its width as a share of the sheet's. Past 1 the sheet is a window on part of the picture. */
  scale?: number;
}

/** The stocks the pieces are printed on, and the ink. */
const INK = tokens.colors.background.default;
const BILL_STOCK = tokens.colors.warning;
const POSTER_STOCK = '#ffffff';
/** The poster's small print on its white: a grey that still reads at that size. */
const POSTER_GREY = '#4a4a4a';
/**
 * A poster's headline, in hundredths of the sheet's width. A line short enough to sit on one tidy line does, at the
 * recruiting line's size or as much smaller as its length needs. A longer one takes two balanced lines and is sized
 * for the half of it, so it is as big as the short ones and never a shrunken single line.
 */
function posterSize(headline: string): number {
  const perLine = (letters: number) => 150 / letters;
  const one = perLine(headline.length);
  const size = one >= 7 ? one : perLine(Math.ceil(headline.length / 2) + 2);
  return Math.round(Math.max(7, Math.min(10.6, size)) * 10) / 10;
}

/** The game's name, as the wordmark draws it and as a product line opens with it. */
const GAME_NAME = 'Never Die Guy';
/** A product line without the name the wordmark over it already says: "Never Die Guy: the dice game" is "The dice game". */
function afterName(product: string): string {
  const rest = product.startsWith(`${GAME_NAME}:`) ? product.slice(GAME_NAME.length + 1).trim() : product;
  return rest.charAt(0).toLocaleUpperCase('en') + rest.slice(1);
}

type TitleAs = 'div' | 'h1' | 'h2';

/** A line of copy as its sentences. */
const sentences = (text: string): string[] => text.split(/(?<=\.)\s+/);

interface PieceProps {
  ad: HeroCorpAd;
  art?: AdArt;
  titleAs: TitleAs;
  titleId?: string;
}

/** A sheet: square-cornered like paper, sized by its own width so its type scales with it. */
const sheetSx = {
  containerType: 'inline-size',
  width: '100%',
  borderRadius: '4px',
  overflow: 'hidden',
} as const;

/**
 * The Dying Saucer's fight bill. Black on yellow, everything centred, the
 * headline in the cabinet's pixel face at the full width of the sheet. The
 * stands sit under the type, printed in the bill's own ink (the drawing is
 * multiplied onto the stock), and the venue is the small line in the bar.
 */
function Bill({ ad, art, titleAs, titleId }: PieceProps) {
  return (
    <Box sx={{ ...sheetSx, bgcolor: BILL_STOCK, color: INK, textAlign: 'center' }} data-ad-look="bill">
      <Box sx={{ px: '5cqw', pt: '4cqw' }}>
        <Box sx={{ borderTop: `3px solid ${INK}`, borderBottom: `1px solid ${INK}`, py: '1.4cqw' }}>
          <Typography component="div" sx={{ fontSize: 'max(0.75rem, 2.9cqw)', lineHeight: 1.2, fontWeight: 600, letterSpacing: '0.06em' }}>{ad.product}</Typography>
        </Box>
        <Typography component={titleAs} id={titleId} sx={{ fontFamily: tokens.fonts.gaming, fontWeight: 700, fontSize: '21.5cqw', lineHeight: 0.8, letterSpacing: '0.01em', m: 0, mt: '3.2cqw', textWrap: 'balance' }}>
          {ad.headline}
        </Typography>
        <Typography component="div" sx={{ fontSize: 'max(0.875rem, 3.4cqw)', lineHeight: 1.3, fontWeight: 600, mt: '2.6cqw' }}>{ad.body}</Typography>
      </Box>
      {art && (
        <Box sx={{ position: 'relative', height: '29cqw', mt: '3.5cqw', borderTop: `1px solid ${INK}` }}>
          <Box component="img" src={art.src} alt="" decoding="async" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', mixBlendMode: 'multiply' }} style={{ objectPosition: art.position ?? 'center' }} />
        </Box>
      )}
      {ad.venue && (
        <Box sx={{ bgcolor: INK, color: BILL_STOCK, py: '2.2cqw', px: '5cqw', mt: art ? 0 : '4cqw' }}>
          <Typography component="div" sx={{ fontSize: 'max(0.8125rem, 3cqw)', lineHeight: 1.2, fontWeight: 600, letterSpacing: '0.06em' }}>{ad.venue}</Typography>
        </Box>
      )}
      <Typography component="div" sx={{ fontSize: 'max(0.6875rem, 2.1cqw)', lineHeight: 1.35, px: '5cqw', py: '2.6cqw', maxWidth: '44em', mx: 'auto' }}>{ad.smallPrint}</Typography>
    </Box>
  );
}

/**
 * HERO CORP's own paper: its recruiting poster, and any department's piece
 * after it. White paper and the company's clean face, left-aligned and tidy,
 * under a staff photo that is cropped the way a company crops one: tight, a
 * little off, somebody cut by the edge. The mark is the skull, printed black.
 * One sheet is printed on black (`stock`): the executive
 * level's, which is no department's, with its picture turned light on dark.
 */
function Poster({ ad, art, titleAs, titleId }: PieceProps) {
  // The executive level's stock: the same sheet printed the other way round, white on the ink.
  const black = ad.stock === 'black';
  const paper = black ? INK : POSTER_STOCK;
  const ink = black ? tokens.colors.text.primary : INK;
  return (
    <Box sx={{ ...sheetSx, bgcolor: paper, color: ink, ...(black ? { border: `1px solid ${tokens.colors.border}` } : {}) }} data-ad-look="poster" data-ad-stock={ad.stock}>
      {art ? (
        // On black the drawing is turned over with its paper and its rule: light lines on the dark.
        <Box sx={{ height: '40cqw', borderBottom: `1px solid ${INK}`, backgroundColor: POSTER_STOCK, backgroundRepeat: 'no-repeat', filter: black ? 'grayscale(1) contrast(1.05) invert(1)' : 'grayscale(1) contrast(1.05)' }} style={{ backgroundImage: `url(${art.src})`, backgroundSize: `${(art.scale ?? 1) * 100}% auto`, backgroundPosition: art.position ?? 'center top' }} />
      ) : (
        <Box sx={{ height: '6px', bgcolor: ink }} />
      )}
      <Box sx={{ px: '6cqw', pt: '5cqw', pb: '4.5cqw' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '2cqw', mb: '3cqw' }}>
          {/* The dome is drawn white; printed on white paper, it is black. */}
          <Box component="img" src={skullDome} alt="" sx={{ width: 'max(18px, 4.6cqw)', height: 'max(20px, 5cqw)', filter: black ? 'none' : 'invert(1)' }} />
          <Typography component="div" sx={{ fontSize: 'max(0.75rem, 2.5cqw)', lineHeight: 1, fontWeight: 600, letterSpacing: '0.04em' }}>{ad.product}</Typography>
        </Box>
        <Typography component={titleAs} id={titleId} sx={{ lineHeight: 0.95, fontWeight: 600, letterSpacing: '-0.035em', m: 0, textWrap: 'balance' }} style={{ fontSize: `${posterSize(ad.headline)}cqw` }}>{ad.headline.replace('HERO CORP', 'HERO\u00a0CORP')}</Typography>
        <Typography component="div" sx={{ fontSize: 'max(0.875rem, 3.1cqw)', lineHeight: 1.4, mt: '3.5cqw', maxWidth: '34em' }}>{ad.body}</Typography>
        <Typography component="div" sx={{ fontSize: 'max(0.6875rem, 2.1cqw)', lineHeight: 1.35, mt: '4cqw', pt: '2.4cqw', borderTop: `1px solid ${ink}`, color: black ? tokens.colors.text.secondary : POSTER_GREY }}>{ad.smallPrint}</Typography>
      </Box>
    </Box>
  );
}

/**
 * The dice game's billboard. The one piece that is not a sheet: a board with
 * a lit frame, standing on two posts. The dark half is the game's own, its
 * wordmark over its line in the pixel face, since this is the game the
 * company made of him. The other half is the picture, shown as it is drawn,
 * ink on white: the board's photograph. The small print is the notice
 * posted at the foot of the structure.
 */
function Billboard({ ad, art, titleAs, titleId }: PieceProps) {
  const frame = tokens.colors.text.primary;
  return (
    <Box sx={{ containerType: 'inline-size', width: '100%' }} data-ad-look="billboard">
      <Box sx={{ display: 'flex', alignItems: 'stretch', bgcolor: INK, border: `3px solid ${frame}`, borderRadius: '4px', overflow: 'hidden', minHeight: art ? '50cqw' : 0 }}>
        <Box sx={{ flex: art ? '0 0 54%' : '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '4cqw', p: '5cqw', color: tokens.colors.text.primary }}>
          <Box>
            {/* The wordmark says the name, so the line under it says only the rest, in the yellow the marquee's second line wears. */}
            <Box component="img" src={wordmark} alt={GAME_NAME} sx={{ display: 'block', width: art ? '40cqw' : '52cqw', height: 'auto' }} />
            <Typography component="div" sx={{ fontFamily: tokens.fonts.gaming, fontWeight: 700, fontSize: 'max(1.25rem, 5cqw)', lineHeight: 1, color: BILL_STOCK, mt: '2cqw' }}>{afterName(ad.product)}</Typography>
          </Box>
          <Typography component={titleAs} id={titleId} sx={{ fontFamily: tokens.fonts.gaming, fontWeight: 700, fontSize: art ? 'max(1.25rem, 7.4cqw)' : 'max(1.25rem, 9.6cqw)', lineHeight: 0.9, m: 0 }}>
            {sentences(ad.headline).map((sentence) => <Box key={sentence} component="span" sx={{ display: 'block', textWrap: 'balance' }}>{sentence}{' '}</Box>)}
          </Typography>
          <Typography component="div" sx={{ fontSize: 'max(0.75rem, 2.5cqw)', lineHeight: 1.4, color: tokens.colors.text.secondary, textWrap: 'pretty' }}>{ad.body}</Typography>
        </Box>
        {art && (
          <Box sx={{ flex: '1 1 auto', minWidth: 0, borderLeft: `3px solid ${frame}`, backgroundColor: POSTER_STOCK, backgroundRepeat: 'no-repeat' }} style={{ backgroundImage: `url(${art.src})`, backgroundSize: `${(art.scale ?? 1) * 100}% auto`, backgroundPosition: art.position ?? 'center' }} />
        )}
      </Box>
      {/* The structure: a walkway under the board, two posts, and the notice posted between them. */}
      <Box aria-hidden sx={{ height: '1.2cqw', mx: '3cqw', bgcolor: tokens.colors.background.elevated, borderBottom: `1px solid ${tokens.colors.border}` }} />
      <Box sx={{ display: 'flex', alignItems: 'stretch', justifyContent: 'space-between', mx: '14cqw', minHeight: '7cqw' }}>
        <Box aria-hidden sx={{ flex: '0 0 2.2cqw', bgcolor: tokens.colors.background.elevated }} />
        <Typography component="div" sx={{ flex: 1, alignSelf: 'center', textAlign: 'center', fontSize: 'max(0.6875rem, 2.1cqw)', lineHeight: 1.35, color: tokens.colors.text.disabled, px: '3cqw', py: '1.6cqw', textWrap: 'balance' }}>{ad.smallPrint}</Typography>
        <Box aria-hidden sx={{ flex: '0 0 2.2cqw', bgcolor: tokens.colors.background.elevated }} />
      </Box>
    </Box>
  );
}

/** What the break says under a printed piece: the spokesman's line, and the player's numbers in the company's voice. */
function Slip({ presenter, figures }: { presenter?: AdPresenter; figures?: string }) {
  if (!presenter && !figures) return null;
  return (
    <Box sx={{ px: 0.5, display: 'flex', flexDirection: 'column', gap: 0.75, textAlign: 'center' }}>
      {presenter && (
        <Typography component="div" sx={{ fontSize: '0.875rem', lineHeight: 1.4, color: tokens.colors.text.primary, textWrap: 'balance' }}>
          {presenter.line && <Box component="span" sx={{ fontStyle: 'italic' }}>{`“${presenter.line}” `}</Box>}
          <Box component="span" sx={{ fontSize: '0.75rem', color: tokens.colors.text.secondary, whiteSpace: 'nowrap' }}>{presenter.name}, {presenter.title.toLowerCase()}</Box>
        </Typography>
      )}
      {figures && <Typography component="div" sx={{ fontSize: '0.6875rem', lineHeight: 1.4, color: tokens.colors.text.disabled, fontFamily: tokens.fonts.mono, textWrap: 'balance' }}>{figures}</Typography>}
    </Box>
  );
}

/** The company's notice: the card every ad wore before the pieces, and the one a dialog wears (the offer). */
function Notice({ ad, presenter, figures, titleAs, titleId }: PieceProps & { presenter?: AdPresenter; figures?: string }) {
  return (
    <Box
      data-ad-look="notice"
      sx={{
        width: '100%',
        px: { xs: 3, sm: 5 },
        py: { xs: 3, sm: 4 },
        bgcolor: tokens.colors.background.paper,
        borderRadius: 3,
        textAlign: 'center',
      }}
    >
      <Box component="img" src={skullDome} alt="" sx={{ width: 40, height: 40, opacity: 0.85, mb: 2 }} />
      <Typography component="div" sx={{ fontSize: '0.75rem', color: tokens.colors.text.secondary, mb: 1.5 }}>{ad.product}</Typography>
      <Typography component={titleAs} id={titleId} sx={{ fontFamily: tokens.fonts.gaming, fontWeight: 700, fontSize: { xs: '1.6rem', sm: '2rem' }, color: tokens.colors.text.primary, lineHeight: 1.15, mb: 1.5, textWrap: 'balance' }}>
        {ad.headline}
      </Typography>
      <Typography component="div" sx={{ fontSize: '0.95rem', color: tokens.colors.text.secondary, lineHeight: 1.5, maxWidth: 420, mx: 'auto', textWrap: 'balance' }}>{ad.body}</Typography>
      <Typography component="div" sx={{ mt: 2.5, fontSize: '0.6875rem', color: tokens.colors.text.disabled, lineHeight: 1.4, maxWidth: 420, mx: 'auto', textWrap: 'balance' }}>{ad.smallPrint}</Typography>
      {figures && (
        <Typography component="div" sx={{ mt: 1, fontSize: '0.6875rem', color: tokens.colors.text.disabled, lineHeight: 1.4, maxWidth: 420, mx: 'auto', fontFamily: tokens.fonts.mono, textWrap: 'balance' }}>{figures}</Typography>
      )}
      {presenter && (
        <Box sx={{ mt: 2.5, pt: 2, borderTop: `1px solid ${tokens.colors.border}`, maxWidth: 420, mx: 'auto', textAlign: 'center' }}>
          {presenter.line && <Typography component="div" sx={{ fontSize: '0.9rem', fontStyle: 'italic', color: tokens.colors.text.primary }}>{`“${presenter.line}”`}</Typography>}
          <Typography component="div" sx={{ mt: 0.5, fontSize: '0.75rem', color: tokens.colors.text.secondary }}>{presenter.name}, {presenter.title.toLowerCase()}</Typography>
        </Box>
      )}
    </Box>
  );
}

interface HeroCorpAdCardProps {
  ad: HeroCorpAd;
  /** The picture for this ad, from a machine that carries the pictures. */
  art?: AdArt;
  /**
   * The card, with an optional presenter: one of the company's licensed
   * heroes fronting the message. The presenter is the sanitised mascot, never
   * the character; see screens/table/mascots.ts.
   */
  presenter?: AdPresenter;
  figures?: string;
  /**
   * `titleAs` makes the headline the heading where the card is the screen
   * (the ad break) or a dialog; the look does not change. `titleId` lands on
   * it for a dialog named by it.
   */
  titleAs?: TitleAs;
  titleId?: string;
}

export function HeroCorpAdCard({ ad, art, presenter, figures, titleAs = 'div', titleId }: HeroCorpAdCardProps) {
  const look = ad.look ?? 'notice';
  const piece: PieceProps = { ad, art, titleAs, titleId };
  let sheet: ReactNode;
  if (look === 'bill') sheet = <Bill {...piece} />;
  else if (look === 'poster') sheet = <Poster {...piece} />;
  else if (look === 'billboard') sheet = <Billboard {...piece} />;
  else sheet = <Notice {...piece} presenter={presenter} figures={figures} />;
  return (
    <Box role="group" aria-label="HERO CORP advertisement" sx={{ width: '100%', maxWidth: 560, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {sheet}
      {look !== 'notice' && <Slip presenter={presenter} figures={figures} />}
    </Box>
  );
}
