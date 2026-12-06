import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { IconButton } from '@mui/material';
import ArrowBackSharpIcon from '@mui/icons-material/ArrowBackSharp';
import { tokens } from '../../theme';
import { canGoBack } from '../../utils/installed';

/**
 * Whether the history has somewhere to go back to, read again on every
 * navigation: the router's (the location) and the browser's own (a link to
 * a place on the page, which the router never sees; InPageEntries numbers
 * its entry on the same event). The answer is the history's own.
 */
export function useCanGoBack(): boolean {
  useLocation();
  const [, moved] = useState(0);
  useEffect(() => {
    const again = () => moved((n) => n + 1);
    window.addEventListener('hashchange', again);
    return () => window.removeEventListener('hashchange', again);
  }, []);
  return canGoBack(window.history.state);
}

/**
 * Back, for the installed layout: a window opened from the home screen or the
 * dock has no browser button. It shows wherever the history has somewhere to
 * go and holds its place, empty, where it has not, so the bar never shifts.
 */
export function BackButton({ size = 40 }: { size?: number }) {
  const navigate = useNavigate();
  if (!useCanGoBack()) return <span style={{ width: size, height: size, flexShrink: 0 }} />;
  return (
    <IconButton aria-label="Back" onClick={() => navigate(-1)} sx={{ width: size, height: size, flexShrink: 0, color: tokens.colors.text.primary }}>
      <ArrowBackSharpIcon />
    </IconButton>
  );
}
