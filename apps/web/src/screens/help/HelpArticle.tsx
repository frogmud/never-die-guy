import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Link } from '@mui/material';
import { SupportPage, SupportSection } from '../../components/SupportPage';

export function HelpArticle({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <SupportPage title={title} intro={intro}>
      {children}
      {title !== 'Help' && (
        <Box component="nav" aria-label="Help navigation" sx={{ mt: 5 }}>
          <Link component={RouterLink} to="/help">Back to Help</Link>
        </Box>
      )}
    </SupportPage>
  );
}

export function HelpSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return <SupportSection id={id} title={title}>{children}</SupportSection>;
}

export function HelpLinks({ links }: { links: { title: string; to: string }[] }) {
  return (
    <Box component="ul" sx={{ pl: 2.5, my: 2, '& li': { mb: 1, lineHeight: 1.8 } }}>
      {links.map((link) => (
        <Box component="li" key={link.to}>
          <Link component={RouterLink} to={link.to}>{link.title}</Link>
        </Box>
      ))}
    </Box>
  );
}
