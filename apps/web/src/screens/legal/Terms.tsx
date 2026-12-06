import { Link as RouterLink } from 'react-router-dom';
import { Link, Typography } from '@mui/material';
import { SupportMeta, SupportPage, SupportSection } from '../../components/SupportPage';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';
import { PUBLISHER } from '../../data/publisher';

export function Terms() {
  usePageTitle(PAGE_TITLES.terms);
  return (
    <SupportPage title="Terms" intro="Never Die Guy is a free comic, wiki, and game from kev.studio. These terms apply when you use the site.">
      <SupportMeta>Updated October 2, 2026</SupportMeta>

      <SupportSection title="Read, play, share a link">
        <Typography component="p">
          You are welcome to read and play for personal use, and to share links
          to the site. The comic, characters, and original artwork belong to
          kev.studio. Never Die Guy is a trademark of {PUBLISHER.legalName},
          which does business as {PUBLISHER.tradeName} (USPTO Serial #{PUBLISHER.serial}). Other credited work
          keeps its own ownership and license. Reusing our work requires
          permission unless the law allows it, including fair use.
        </Typography>
      </SupportSection>

      <SupportSection title="Keep the trouble in the game">
        <Typography component="p">
          Use the site lawfully. Do not attack its systems, bypass security,
          overload the service, or use it to violate someone else's rights.
          We may block access that threatens the site or breaks these terms.
        </Typography>
        <Typography component="p">
          The game's bills and items have no cash value. There are no purchases
          or cash prizes here. HERO CORP ads are part of the fiction; playing
          does not put you on its payroll.
        </Typography>
      </SupportSection>

      <SupportSection title="A work in progress">
        <Typography component="p">
          Pages, artwork, and game rules can change. The site is provided as
          available, without a promise that it will always be uninterrupted or
          error-free. Game runs are temporary, and browser saves can be lost if
          you clear site data or change devices.
        </Typography>
        <Typography component="p">
          To the extent the law allows, the site is provided without warranties.
          Nothing in these terms takes away rights or remedies that the law
          does not allow us to exclude. Other websites linked here have their
          own terms and privacy policies.
        </Typography>
      </SupportSection>

      <SupportSection title="Questions or changes">
        <Typography component="p">
          For permission to reuse work, a problem with the site, or a question
          about these terms, email{' '}
          <Link href="mailto:kevin@neverdieguy.com">kevin@neverdieguy.com</Link>.
          Our <Link component={RouterLink} to="/privacy">Privacy page</Link>{' '}
          explains local saves and the services we use.
        </Typography>
        <Typography component="p">
          We will update this page when the terms change and give at least
          30 days' notice before material changes take effect. If you do not
          agree to the terms, please stop using the site.
        </Typography>
      </SupportSection>
    </SupportPage>
  );
}
