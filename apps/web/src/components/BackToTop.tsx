import { useState, useEffect } from 'react';
import { Fab } from '@mui/material';
import UpIcon from '@mui/icons-material/KeyboardArrowUpSharp';
import { tokens } from '../theme';
import { useIsMobile } from './ds';
import { useSettings } from '../contexts/SettingsContext';
import { BOTTOM_NAV_HEIGHT } from './layout/BottomNav';

const FAB_MARGIN = 24; // margin from edge
const FOOTER_HEIGHT = 56; // approximate footer height
const FAB_SIZE = 40; // MUI's small Fab

/**
 * What a phone page keeps clear at its foot while the button shows: the
 * button and 16 above it, so the page's last line (Help's note under Open
 * email draft) ends above the button instead of under it.
 */
export const BACK_TO_TOP_CLEARANCE = FAB_SIZE + 16;

/**
 * Floating "Back to Top" button that appears after scrolling down.
 * Where a page lands when the route changes is ScrollMemory's.
 * Adjusts position to avoid overlapping with footer. `onVisibleChange` tells
 * the shell when it shows, so a phone page can leave room for it.
 */
export function BackToTop({ onVisibleChange }: { onVisibleChange?: (visible: boolean) => void }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { onVisibleChange?.(visible); }, [visible, onVisibleChange]);
  const [bottomOffset, setBottomOffset] = useState(FAB_MARGIN);
  const isMobile = useIsMobile();
  // Reduced motion, the site's switch or the system's: the page goes to the
  // top at once. Root's rule shortens animations and transitions, not a
  // smooth scroll, which ran its whole length (November 21, 2026 review, A2).
  const { reducedMotion } = useSettings();
  // On mobile the fixed BottomNav owns the bottom of the viewport; lift the FAB above it.
  const baseOffset = isMobile ? FAB_MARGIN + BOTTOM_NAV_HEIGHT : FAB_MARGIN;

  // Show/hide button and adjust position based on scroll
  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > 300);

      if (isMobile) {
        // No footer on mobile; just keep the FAB clear of the fixed bottom nav.
        setBottomOffset(baseOffset);
        return;
      }

      // Calculate if FAB would overlap footer
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      const distanceFromBottom = docHeight - scrollBottom;

      // When near bottom, push FAB up to avoid footer
      if (distanceFromBottom < FOOTER_HEIGHT + FAB_MARGIN) {
        setBottomOffset(FOOTER_HEIGHT + FAB_MARGIN - distanceFromBottom + FAB_MARGIN);
      } else {
        setBottomOffset(FAB_MARGIN);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial check
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isMobile, baseOffset]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
  };

  if (!visible) return null;

  return (
    <Fab
      size="small"
      onClick={scrollToTop}
      sx={{
        position: 'fixed',
        bottom: bottomOffset,
        right: FAB_MARGIN,
        bgcolor: tokens.colors.background.elevated,
        color: tokens.colors.text.primary,
        border: `1px solid ${tokens.colors.border}`,
        '&:hover': {
          bgcolor: tokens.colors.background.paper,
        },
        zIndex: 1200,
      }}
      aria-label="Back to top"
    >
      <UpIcon />
    </Fab>
  );
}
