import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Container } from '@mui/material';
import SupportIcon from '@mui/icons-material/SupportAgentSharp';
import { tokens } from '../theme';
import { MAIN_ID, SkipLink } from '../components/SkipLink';
import { PAGE_TITLES, usePageTitle } from '../data/page-titles';

// Text hover is underline: the brand red under 18px is under 4.5 to 1 here.
const footerLinkSx = { color: 'inherit', textDecoration: 'none', cursor: 'pointer', '&:hover': { textDecoration: 'underline', textUnderlineOffset: '3px' } } as const;

export function NotFoundStandalone() {
  usePageTitle(PAGE_TITLES.notFound);
  const navigate = useNavigate();

  return (
    <Box sx={{ minHeight: '100dvh', width: '100%', backgroundColor: tokens.colors.background.default }}>
      <SkipLink />
      {/* Header */}
      <Box
        component="header"
        sx={{
          py: 2,
          px: 4,
          borderBottom: `1px solid ${tokens.colors.border}`,
        }}
      >
        {/* A link, so the keyboard reaches it. White: the brand red under
            18px is under 4.5 to 1 on the page, and the red 404 below carries
            the colour. Hover underlines, as text links do. */}
        <Typography
          variant="h6"
          component={RouterLink}
          to="/"
          sx={{
            display: 'block',
            fontWeight: 600,
            color: tokens.colors.text.primary,
            cursor: 'pointer',
            textDecoration: 'none',
            '&:hover': { textDecoration: 'underline', textUnderlineOffset: '3px' },
          }}
        >
          Never Die Guy
        </Typography>
      </Box>

      {/* Main content */}
      <Container
        component="main"
        id={MAIN_ID}
        maxWidth="sm"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 'calc(100dvh - 160px)',
          textAlign: 'center',
          py: 4,
        }}
      >
        <Typography
          variant="h1"
          sx={{
            fontSize: { xs: '6rem', md: '10rem' },
            fontWeight: 600,
            color: tokens.colors.primary,
            lineHeight: 1,
            mb: 2,
          }}
        >
          404
        </Typography>
        <Typography variant="h4" component="h2" sx={{ mb: 2, fontWeight: 600 }}>
          Page not found
        </Typography>
        <Typography
          variant="body1"
          sx={{ color: tokens.colors.text.secondary, mb: 4, maxWidth: 400 }}
        >
          The page you're looking for doesn't exist or has been moved. Check the URL or navigate back to safety.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Button variant="contained" size="large" onClick={() => navigate('/')}>
            Go home
          </Button>
          <Button
            variant="outlined"
            size="large"
            startIcon={<SupportIcon />}
            onClick={() => navigate('/help')}
          >
            Contact Support
          </Button>
        </Box>
      </Container>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          py: 3,
          px: 2,
          borderTop: `1px solid ${tokens.colors.border}`,
          textAlign: 'center',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 4, mb: 2 }}>
          <Typography
            variant="body2"
            component={RouterLink}
            to="/terms"
            sx={footerLinkSx}
          >
            Terms
          </Typography>
          <Typography
            variant="body2"
            component={RouterLink}
            to="/privacy"
            sx={footerLinkSx}
          >
            Privacy
          </Typography>
          <Typography
            variant="body2"
            component={RouterLink}
            to="/help"
            sx={footerLinkSx}
          >
            Help
          </Typography>
        </Box>
        <Typography variant="caption" sx={{ color: tokens.colors.text.disabled }}>
          NDG26 Prototype v1
        </Typography>
      </Box>
    </Box>
  );
}
