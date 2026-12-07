import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { BaseCard } from '@neverdieguy/ui';
import { tokens } from '@neverdieguy/tokens';
import { useHeroCorpTheme } from './palette';

/**
 * Shared type and surface treatments for the corporate site.
 *
 * The palette is black and white, so shape, weight, and spacing carry every
 * distinction a colour would normally make. Keeping these in one place is what
 * stops a dozen thin pages from each inventing their own hierarchy.
 *
 * BONES components are used where one exists and are recoloured through `sx`
 * rather than reimplemented.
 */

const SECTION_ANCHOR_OFFSET = 88;

/** Sections sit below the 64px sticky header, so anchors need clearance. */
export const sectionSx = {
  scrollMarginTop: `${SECTION_ANCHOR_OFFSET}px`,
  py: { xs: 5, md: 9 },
};

/**
 * A role of the BONES ramp as styles: its weight, its tracking, and its size
 * and line height on a desk and on a phone (600 and under), in rem so the
 * reader's own text size still scales it.
 */
export function roleSx(role: { size: readonly [number, number]; leading: readonly [number, number]; weight: number; tracking?: string }) {
  const [desk, phone] = role.size;
  const [deskLeading, phoneLeading] = role.leading;
  return {
    fontWeight: role.weight,
    fontSize: { xs: `${phone / 16}rem`, sm: `${desk / 16}rem` },
    lineHeight: { xs: phoneLeading / phone, sm: deskLeading / desk },
    letterSpacing: role.tracking ?? 0,
  };
}

export function SectionHeading({ children }: { children: string }) {
  const { palette } = useHeroCorpTheme();
  return (
    <Typography
      variant="h2"
      sx={{
        fontFamily: tokens.fonts.primary,
        ...roleSx(tokens.type.sectionTitle),
        color: palette.textPrimary,
        mb: 3,
      }}
    >
      {children}
    </Typography>
  );
}

export function Eyebrow({ children }: { children: string }) {
  const { palette } = useHeroCorpTheme();
  return (
    <Typography
      component="p"
      sx={{
        fontFamily: tokens.fonts.primary,
        fontSize: '0.8125rem',
        lineHeight: 18 / 13,
        fontWeight: 600,
        color: palette.textMuted,
        mb: 1.5,
      }}
    >
      {children}
    </Typography>
  );
}

export function CardTitle({ children }: { children: string }) {
  const { palette } = useHeroCorpTheme();
  return (
    <Typography
      component="h3"
      sx={{
        fontFamily: tokens.fonts.primary,
        fontWeight: 600,
        fontSize: '1.1875rem',
        lineHeight: 1.35,
        color: palette.textPrimary,
      }}
    >
      {children}
    </Typography>
  );
}

export function BodyText({
  children,
  size = 'small',
}: {
  children: string;
  size?: 'small' | 'large';
}) {
  const { palette } = useHeroCorpTheme();
  return (
    <Typography
      sx={{
        fontFamily: tokens.fonts.primary,
        fontSize: size === 'large' ? { xs: '1.0625rem', sm: '1.1875rem' } : { xs: '0.9375rem', sm: '1rem' },
        lineHeight: size === 'large' ? 1.7 : 1.65,
        color: palette.textSecondary,
      }}
    >
      {children}
    </Typography>
  );
}

/** A quiet closing statement. Smaller and dimmer than body copy. */
export function NoteText({ children }: { children: string }) {
  const { palette } = useHeroCorpTheme();
  return (
    <Typography
      sx={{
        fontFamily: tokens.fonts.primary,
        fontSize: '0.875rem',
        lineHeight: 1.6,
        color: palette.textMuted,
      }}
    >
      {children}
    </Typography>
  );
}

/** BONES BaseCard, recoloured to the monochrome palette. */
export function CorporateCard({ children }: { children: ReactNode }) {
  const { palette } = useHeroCorpTheme();
  return (
    <BaseCard
      sx={{
        height: '100%',
        // The site sets no border-box rule, so without this the card is its
        // row's height plus its own padding and border, and in a grid of more
        // than one row it runs down over the card beneath it.
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 1.5,
        backgroundColor: palette.surfaceRaised,
        border: `1px solid ${palette.border}`,
      }}
    >
      {children}
    </BaseCard>
  );
}

/**
 * Responsive grid used for card rows and image rows.
 *
 * Image rows sit at the design's 24px gap, where the pictures are the content
 * and a tight gutter reads as one block. Cards carry their own border and
 * ground, so they need more air between them than photographs do before they
 * stop reading as separate statements.
 */
export function Grid({
  children,
  columns = 3,
  gap = 3,
}: {
  children: ReactNode;
  columns?: 2 | 3 | 4;
  gap?: number;
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        // Both axes named explicitly. A single `gap` is enough in theory, but
        // the cards were meeting edge to edge between rows, and stating the row
        // gap separately makes that impossible to reintroduce.
        columnGap: gap,
        rowGap: gap,
        alignItems: 'stretch',
        // Four across is too narrow to read on a tablet, so a four-set steps
        // down through two rather than straight from four to one.
        gridTemplateColumns: {
          xs: '1fr',
          sm: columns === 4 ? 'repeat(2, minmax(0, 1fr))' : '1fr',
          md: `repeat(${columns}, minmax(0, 1fr))`,
        },
      }}
    >
      {children}
    </Box>
  );
}
