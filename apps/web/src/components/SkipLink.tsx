import { Box } from '@mui/material';
import { tokens } from '../theme';
import { srOnly } from '../utils/sr-only';

/** The id every page's main landmark carries, for the skip link. */
export const MAIN_ID = 'main';

/**
 * "Skip to content", the first Tab stop on the page. Out of sight until the
 * keyboard reaches it, then shown in the top left corner over the chrome; it
 * moves focus to the main landmark, so the next Tab starts inside the page
 * instead of walking the rail. The landmark is focusable only for that hand
 * over (a tabindex for as long as it holds focus, so a click on the page's
 * blank space still focuses nothing), and shows no ring: it is not a
 * control. Appears at once: no slide, no fade.
 *
 * NEVER DIE GUY
 */
export function SkipLink() {
  const skip = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const main = document.getElementById(MAIN_ID);
    if (!main) return;
    // Focus by script rather than the fragment, so the URL keeps its hash
    // (Help's sections live there) and no history entry is added.
    event.preventDefault();
    main.setAttribute('tabindex', '-1');
    main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true });
    main.focus();
  };
  return (
    <Box
      component="a"
      href={`#${MAIN_ID}`}
      onClick={skip}
      sx={{
        ...srOnly,
        '&:focus, &:focus-visible': {
          position: 'fixed',
          top: 12,
          left: 12,
          width: 'auto',
          height: 'auto',
          overflow: 'visible',
          clipPath: 'none',
          zIndex: 1600,
          px: 2,
          py: 1.5,
          borderRadius: 1,
          bgcolor: tokens.colors.background.elevated,
          border: `1px solid ${tokens.colors.border}`,
          color: tokens.colors.text.primary,
          font: 'var(--type-control)',
          textDecoration: 'none',
        },
      }}
    >
      Skip to content
    </Box>
  );
}
