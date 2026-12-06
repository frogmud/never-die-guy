/**
 * The logos: each mark in white, black and the brand red, on the ground it is
 * made for, with its file to download. The page mirrors the Logo page of the
 * Figma file; the files are the apps' own, recoloured by scripts/bones/logos.mjs.
 */

import { Box, Typography } from '@mui/material';
import DownloadIcon from '@mui/icons-material/DownloadSharp';
import { tokens } from '@neverdieguy/tokens';
import { Chip } from '@neverdieguy/ui';
import { DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Body, mono } from '../../docs/type';
import { LOGO_COLOURS, LOGO_MARKS, logoSrc, type LogoColour, type LogoMark } from '../../logos';

/** The ground a colour is drawn on here: black needs the light one. */
const GROUND: Record<LogoColour, string> = {
  white: tokens.colors.background.default,
  red: tokens.colors.background.default,
  black: '#ffffff',
};

const HEX: Record<LogoColour, string> = { white: '#FFFFFF', black: '#000000', red: tokens.colors.primary };

function Tile({ mark, colour }: { mark: LogoMark; colour: LogoColour }) {
  const src = logoSrc(mark, colour);
  return (
    <Box>
      <Box sx={{ height: 200, px: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: `${tokens.radius.lg}px`, border: `1px solid ${tokens.colors.border}`, bgcolor: GROUND[colour] }}>
        <Box component="img" src={src} alt={`${mark.alt}, in ${colour}`} loading="lazy" sx={{ display: 'block', width: mark.shown, maxWidth: '100%', aspectRatio: String(mark.ratio), height: 'auto', maxHeight: 152 }} />
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mt: 1 }}>
        <Typography sx={{ ...mono, fontSize: '0.75rem' }}>{colour} · {HEX[colour]}</Typography>
        <Box component="a" href={src} download aria-label={`Download ${mark.name} in ${colour}, SVG`} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: '0.8125rem', fontWeight: 500, color: tokens.colors.info, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
          <DownloadIcon aria-hidden sx={{ fontSize: 16 }} />
          SVG
        </Box>
      </Box>
    </Box>
  );
}

export function Logo() {
  return (
    <DocPage
      eyebrow="Raw assets"
      title="Logo"
      lead="Three marks: the NEVER DIE GUY wordmark, the pixel skull, and the HERO CORP lockup. Each comes in white, black and the brand red, and each file here is the one the apps ship."
      meta={<><Chip label="SVG" variant="outline" /><Chip label="3 colors" variant="outline" /></>}
      sections={[
        ...LOGO_MARKS.map((mark) => ({
          id: mark.file,
          title: mark.name,
          content: (
            <>
              <Prose>{mark.detail}</Prose>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' }, gap: 3 }}>
                {LOGO_COLOURS.map((colour) => <Tile key={colour} mark={mark} colour={colour} />)}
              </Box>
            </>
          ),
        })),
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Use white on the dark surfaces and black on white or paper stock.', dont: "Don't set the red mark on a colored or photographic ground. It is for the dark page and for white." },
                { do: 'Use the red of the tokens, primary, when the mark is red.', dont: "Don't recolor a mark to any other color, and don't tint it with the error red." },
                { do: 'Use the skull where the name will not fit: an icon, a tab, a small header.', dont: "Don't redraw, outline, stretch or re-letter a mark. The wordmark is drawn by hand; use the file." },
              ]} />
              <Body sx={{ mt: 3, maxWidth: '65ch' }}>The Figma library holds the full set: the wordmark with and without the trademark sign, the skull at three sizes, and the lockup stacked or on one line, with or without its tagline.</Body>
            </>
          ),
        },
      ]}
    />
  );
}
