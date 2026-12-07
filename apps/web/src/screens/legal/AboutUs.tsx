import { Link as RouterLink } from 'react-router-dom';
import { Box, Typography, Link } from '@mui/material';
import { beforeArchiveUrl } from '../../data/before-archive';
import { SupportPage } from '../../components/SupportPage';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';

/**
 * About: the creator's own copy (November 16, 2026), first person, as he
 * wrote it, and the hub for the pages around the comic (November 22, 2026):
 * Before Never Die Guy, Making Never Die Guy and Credits, one line each
 * (Making's line is on previews and staging only until the creator's next
 * pass at it: December 6, 2026). The
 * credits, the trademark line and the thank-yous moved to `/credits`
 * (screens/legal/Credits.tsx).
 */
export function AboutUs() {
  usePageTitle(PAGE_TITLES.about);
  return (
    <SupportPage
      title="About"
      intro="Never Die Guy is a comic about a superhero who keeps coming back from the dead and the people who work alongside him. Set in New Jersey, the story follows a dangerous workplace, difficult recoveries, and the occasional fireworks show."
    >
      <Typography component="p">
        <Link component={RouterLink} to="/read">Volume 1 is here in full</Link>. It
        is free to read and the whole website is ad-free; so please have fun{' '}
        <Link component={RouterLink} to="/wiki">getting lost in the details</Link>.
        Volume 2 would be fun to make. I have more stories for these
        characters, but I don't know yet when I'll be able to draw them. For
        now, I'm glad to have this first volume here and to share it with you.
      </Typography>
      {/* The hub (November 22, 2026): the pages around the comic, one line each. */}
      <Box component="ul" sx={{ listStyle: 'none', '&&': { pl: 0 } }}>
        <li><Link href={beforeArchiveUrl()}>Before Never Die Guy</Link>: early drawings on kev.studio</li>
        {/* Off production until the creator's next pass (`__MAKING__`, vite.config.ts). */}
        {__MAKING__ && <li><Link component={RouterLink} to="/making-never-die-guy">Making Never Die Guy</Link>: how this version got made</li>}
        <li><Link component={RouterLink} to="/credits">Credits</Link>: who made it and who helped</li>
      </Box>
    </SupportPage>
  );
}
