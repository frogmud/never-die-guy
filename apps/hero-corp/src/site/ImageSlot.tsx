import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { useHeroCorpTheme } from './palette';

/**
 * A labelled placeholder for artwork that has not been selected yet.
 *
 * The corporate brand is headed for black and white photography (stock,
 * generated, or from the creator's existing bank). Until those images are
 * chosen, every intended image position is marked here rather than left to be
 * rediscovered later. Each slot states its purpose, its aspect ratio, and a
 * stable `id`, so a chosen file can be mapped to a position without guesswork.
 *
 * These are preview scaffolding and are expected to disappear. They are NOT a
 * BONES component and must not be treated as one.
 *
 * Related: the BONES "Sprite Frame" dashed drop-target serves the same role in
 * Figma. This is the web equivalent for this surface only.
 */

export interface ImageSlotSpec {
  /** Stable identifier, used to map a chosen file to this position. */
  id: string;
  /** What the image should show. */
  label: string;
  /** CSS aspect ratio, e.g. '16 / 9'. */
  ratio: string;
  /** Optional direction for whoever selects the image. */
  note?: string;
  /**
   * The chosen photograph, served from `public/photography/`. When present the
   * slot renders the image and drops its scaffolding; when absent it stays a
   * labelled placeholder, so an unfilled position is still obvious.
   */
  src?: string;
}

export interface ImageSlotProps {
  spec: ImageSlotSpec;
  /**
   * Content rendered behind the label, used by the banner so the intended tone
   * is still visible while the real photograph is missing.
   */
  children?: ReactNode;
  /** Drop the dashed frame and sit the label over existing content. */
  overlay?: boolean;
}

export function ImageSlot({ spec, children, overlay = false }: ImageSlotProps) {
  const { palette } = useHeroCorpTheme();

  const caption = (
    <Box
      sx={{
        display: 'inline-flex',
        flexDirection: 'column',
        gap: 0.25,
        px: 1.25,
        py: 0.75,
        borderRadius: `${tokens.radius.sm}px`,
        // The label has to stay legible over a photograph-shaped hole in either
        // mode, so it carries its own ground rather than trusting what is
        // behind it.
        backgroundColor: palette.pageBg,
        border: `1px solid ${palette.border}`,
        maxWidth: '100%',
      }}
    >
      <Typography
        component="span"
        sx={{
          fontFamily: tokens.fonts.mono,
          fontSize: '0.75rem',
          color: palette.textMuted,
        }}
      >
        Image slot · {spec.ratio.replace(/\s/g, '')} · {spec.id}
      </Typography>
      <Typography
        component="span"
        sx={{
          fontFamily: tokens.fonts.primary,
          fontSize: '0.875rem',
          fontWeight: 600,
          color: palette.textPrimary,
        }}
      >
        {spec.label}
      </Typography>
      {spec.note && (
        <Typography
          component="span"
          sx={{
            fontFamily: tokens.fonts.primary,
            fontSize: '0.8125rem',
            color: palette.textSecondary,
          }}
        >
          {spec.note}
        </Typography>
      )}
    </Box>
  );

  if (overlay) {
    /*
      Overlay slots sit BEHIND their children, never instead of them. The banner
      passes the whole hero through here - scrim, headline, intro - so swapping
      children out for the photograph would empty the homepage. The photograph
      is a backdrop; the caller is responsible for staying legible over it.
    */
    return (
      <Box sx={{ position: 'relative' }}>
        {spec.src && (
          <Box
            component="img"
            src={spec.src}
            alt=""
            sx={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              zIndex: 0,
            }}
          />
        )}
        {children}
        {/* The scaffolding label only appears while the photograph is missing. */}
        {!spec.src && (
          <Box sx={{ position: 'absolute', left: 16, bottom: 16, zIndex: 2 }}>{caption}</Box>
        )}
      </Box>
    );
  }

  if (spec.src) {
    return (
      <Box
        component="img"
        src={spec.src}
        alt={spec.label}
        loading="lazy"
        sx={{
          display: 'block',
          width: '100%',
          aspectRatio: spec.ratio,
          // The library is shot wider than several of these slots, so the frame
          // crops rather than letterboxing: a 3:2 photograph in a 4:5 position
          // has to lose its edges somewhere.
          objectFit: 'cover',
          borderRadius: `${tokens.radius.lg}px`,
          backgroundColor: palette.surface,
        }}
      />
    );
  }

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        aspectRatio: spec.ratio,
        borderRadius: `${tokens.radius.lg}px`,
        border: `1px dashed ${palette.border}`,
        backgroundColor: palette.surface,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
      }}
    >
      {children}
      <Box sx={{ position: 'relative', zIndex: 2, textAlign: 'center' }}>{caption}</Box>
    </Box>
  );
}
