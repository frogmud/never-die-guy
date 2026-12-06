import { Box, Typography, Link } from '@mui/material';
import { SupportPage } from '../../components/SupportPage';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';
import { beforeArchiveUrl } from '../../data/before-archive';
import { PUBLISHER } from '../../data/publisher';

/**
 * Credits: who made it and who helped (November 22, 2026), moved out of
 * About when About became the hub for Before, Making and Credits. The roles
 * come first, one to a line, then the thank-yous in the creator's own words,
 * as he wrote them for About on November 16. Keith Hagins' role line is the
 * creator's wording. The publisher's name, site and the mark's serial come
 * from data/publisher.ts; the mark is an application, so the line says
 * trademark and names the serial.
 */
export function Credits() {
  usePageTitle(PAGE_TITLES.credits);
  return (
    <SupportPage title="Credits">
      <Box component="ul" sx={{ listStyle: 'none', '&&': { pl: 0 } }}>
        <li>
          Created and published by K.M. Prendergast aka @frogmud aka{' '}
          <Link href={PUBLISHER.url} target="_blank" rel="noopener noreferrer">{PUBLISHER.tradeName}</Link>
        </li>
        <li>
          Characters originated by Keith Hagins
          <br />
          <Link href={beforeArchiveUrl()}>Before Never Die Guy on kev.studio</Link>
        </li>
        <li>
          {PUBLISHER.mark}™ is a trademark of {PUBLISHER.legalName} (application serial no. {PUBLISHER.serial})
        </li>
      </Box>
      <Typography component="p">
        Thank you to Keith Hagins for inventing several of these characters,
        teaching me to invent my own characters, and pushing us to share this
        story we've been working on together since we were kids.
      </Typography>
      <Typography component="p">
        Thank you to Leela Prendergast and Nefertiti Jenkins for their ongoing
        creative support and art assistance.
      </Typography>
      <Typography component="p">
        Thank you all for reading.
      </Typography>
    </SupportPage>
  );
}
