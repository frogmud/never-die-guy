import { ReactNode } from 'react';
import { Box, Typography, SxProps, Theme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

export interface ArtworkPlaceholderProps {
  /**
   * What belongs in this box, as the person filling it will look for it:
   * "Keith's top hat", "Pages 79–80". Reads as the strong line.
   */
  label?: string;
  /** A small line over the label: an issue, a volume, a category. */
  eyebrow?: string;
  /** The state line under the label. Defaults to "Artwork to come"; an empty string leaves it out. */
  note?: ReactNode;
  /** CSS aspect-ratio of the box. Ignored when `fill` is set. */
  ratio?: string;
  /** Cover the nearest positioned parent instead of sizing itself. */
  fill?: boolean;
  /** Hide from assistive technology when the box only repeats nearby text. */
  decorative?: boolean;
  /** An action under the note, such as a retry button. */
  children?: ReactNode;
  className?: string;
  sx?: SxProps<Theme>;
}

/**
 * ArtworkPlaceholder - the empty image. Maps to the BONES "Artwork
 * Placeholder" component (Ratio=4:3|1:1|3:4).
 *
 * One dashed box for every place art is still to come: a wiki gallery slot,
 * an equipment detail, a reader page. It names what belongs there so a hole
 * is easy to find and fill, and it carries no art of its own, so swapping in
 * the real image later touches nothing around it. Its children keep plain
 * tags (span, strong, p) so a host stylesheet can size them by context.
 */
export function ArtworkPlaceholder({
  label,
  eyebrow,
  note = 'Artwork to come',
  ratio = '4 / 3',
  fill = false,
  decorative = false,
  children,
  className,
  sx,
}: ArtworkPlaceholderProps) {
  return (
    <Box
      className={['ndg-artwork-placeholder', className].filter(Boolean).join(' ')}
      aria-hidden={decorative || undefined}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 0.5,
        boxSizing: 'border-box',
        padding: 2,
        textAlign: 'center',
        color: tokens.colors.text.secondary,
        backgroundColor: tokens.colors.background.paper,
        border: `1px dashed ${tokens.colors.border}`,
        borderRadius: `${tokens.radius.md}px`,
        ...(fill ? { position: 'absolute', inset: 0 } : { width: '100%', aspectRatio: ratio }),
        ...sx,
      }}
    >
      {eyebrow && (
        <Typography component="span" variant="caption" className="ndg-artwork-placeholder__eyebrow"
          sx={{ fontSize: '0.8125rem', lineHeight: 18 / 13, fontWeight: 400, letterSpacing: 0, color: tokens.colors.text.secondary }}>
          {eyebrow}
        </Typography>
      )}
      {label && (
        <Typography component="strong" variant="body2" className="ndg-artwork-placeholder__label"
          sx={{ fontSize: '0.9375rem', lineHeight: 20 / 15, fontWeight: 500, color: tokens.colors.text.primary, textWrap: 'balance' }}>
          {label}
        </Typography>
      )}
      {note && (
        <Typography component="p" variant="caption" className="ndg-artwork-placeholder__note" sx={{ m: 0, fontSize: '0.8125rem', lineHeight: 18 / 13 }}>
          {note}
        </Typography>
      )}
      {children}
    </Box>
  );
}
