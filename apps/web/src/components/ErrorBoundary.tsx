import { Component, ReactNode } from 'react';
import { Box, Button, Typography } from '@mui/material';
import RefreshIcon from '@mui/icons-material/RefreshSharp';
import HomeIcon from '@mui/icons-material/HomeSharp';
import { tokens } from '../theme';
import { trackEvent } from '../analytics';

interface Props {
  children: ReactNode;
  /**
   * Changes when the page does (App.tsx passes the location's pathname), and
   * the boundary lets a caught crash go so the new page renders. Without it
   * Back and Forward changed the URL under "Something went wrong" until a
   * reload (S1 in the logic review, October 17, 2026).
   */
  resetKey?: string;
  /**
   * Where Go Home goes: the site's root, or the offline build's hash route
   * (`#/`), which a file:// page can reach without a load (October 17, 2026).
   */
  home?: string;
}

interface State {
  hasError: boolean;
  error: unknown;
}

/** The words of whatever was thrown: an Error's message, or the value itself. React hands the boundary a string or undefined as readily as an Error. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try { return String(error); } catch { return ''; }
}

/**
 * Global error boundary - catches React errors and displays fallback UI.
 *
 * It wraps the whole app, so the copy stays neutral: most of what it catches is
 * the comic, the wiki, or a chrome page, not the game. It also does not promise
 * saved progress - a run lives in memory and dies with the tab.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error);
    // Counted, not reported: the message only, and only with the toggle on.
    // Read through errorMessage: a thrown string has no `.message`, and a
    // throw inside the boundary's own catch would take the page down for
    // good (November 21, 2026 review, S1).
    trackEvent('app_error', { message: errorMessage(error).slice(0, 120) });
    console.error('[ErrorBoundary] Component stack:', errorInfo.componentStack);
  }

  componentDidUpdate(previous: Props, previousState: State) {
    // Only a crash caught under the old key goes: a page that throws on
    // arrival is caught in the update that brings the new key, and clearing
    // it there would render the throw a second time.
    if (this.state.hasError && previousState.hasError && previous.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  handleRefresh = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    const home = this.props.home ?? '/';
    window.location.href = home;
    // A hash home loads nothing, so the boundary lets the crash go itself and
    // the router renders the home route; a crash there is caught again.
    if (home.startsWith('#')) this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100dvh',
            bgcolor: tokens.colors.background.default,
            color: tokens.colors.text.primary,
            p: 4,
            textAlign: 'center',
          }}
        >
          <Box
            component="img"
            src="/logos/ndg-skull-dome.svg"
            alt="Never Die Guy"
            sx={{ width: 80, height: 80, mb: 3, opacity: 0.6 }}
          />
          <Typography
            variant="h1"
            sx={{
              mb: 2,
              color: tokens.colors.primary,
            }}
          >
            Something went wrong
          </Typography>
          <Typography
            sx={{
              color: tokens.colors.text.secondary,
              mb: 4,
              maxWidth: 400,
            }}
          >
            This page ran into an unexpected error. Refreshing usually clears it.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={this.handleRefresh}
              sx={{
                borderColor: tokens.colors.border,
                color: tokens.colors.text.primary,
                fontFamily: tokens.fonts.mono,
                '&:hover': {
                  borderColor: tokens.colors.primary,
                  bgcolor: 'transparent',
                },
              }}
            >
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<HomeIcon />}
              onClick={this.handleGoHome}
              sx={{
                bgcolor: tokens.colors.primary,
                color: tokens.colors.background.default,
                fontFamily: tokens.fonts.mono,
                // Holds its colour under MUI's contained hover; nothing else changes.
                '&:hover': {
                  bgcolor: tokens.colors.primary,
                },
              }}
            >
              Go Home
            </Button>
          </Box>
          {import.meta.env.DEV && this.state.error !== null && this.state.error !== undefined && (
            <Box
              sx={{
                mt: 4,
                p: 2,
                bgcolor: tokens.colors.background.elevated,
                borderRadius: 1,
                maxWidth: 600,
                overflow: 'auto',
              }}
            >
              <Typography
                sx={{
                  fontFamily: tokens.fonts.mono,
                  fontSize: '0.75rem',
                  color: tokens.colors.text.secondary,
                  whiteSpace: 'pre-wrap',
                  textAlign: 'left',
                }}
              >
                {errorMessage(this.state.error)}
              </Typography>
            </Box>
          )}
        </Box>
      );
    }

    return this.props.children;
  }
}
