import { Link as RouterLink } from 'react-router-dom';
import { Link, Typography } from '@mui/material';
import { SupportMeta, SupportPage, SupportSection } from '../../components/SupportPage';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';

export function Privacy() {
  usePageTitle(PAGE_TITLES.privacy);
  return (
    <SupportPage title="Privacy" intro="You can read the comic, browse the wiki, and play without an account. Here is what the site remembers.">
      <SupportMeta>Updated November 21, 2026</SupportMeta>

      {/* What the app keeps, read from the code that keeps it: the settings
          and sound contexts, the reader's state and the session purse
          (finding S9 in the October 10 logic review; October 17, 2026). */}
      <SupportSection title="On your device">
        <Typography component="p">
          Your browser keeps the site's settings (analytics, text size, and
          reduced motion once you have chosen it), the game's switches (sound,
          animations, volume), your place in the comic, your bookmarks, the wiki
          articles you save, your last few wiki searches, and the reading mode. These stay in this browser's local storage; they do not
          sync to an account, and there is no player number.
        </Typography>
        <Typography component="p">
          The bills you win are a purse that lasts the tab: it survives a reload
          and is gone when you close the tab. A match itself lives in memory and
          ends with the page.
        </Typography>
        <Typography component="p">
          You can change preferences in <Link component={RouterLink} to="/settings">Settings</Link>.
          Clearing this site's data in your browser removes all of it, bookmarks
          included.
        </Typography>
      </SupportSection>

      <SupportSection title="Visits and services">
        <Typography component="p">
          Vercel hosts the site and provides page-view analytics: pages visited,
          referring sites, approximate location, and browser and device details.
          Vercel uses a temporary visitor identifier without third-party tracking
          cookies. Its <Link href="https://vercel.com/docs/analytics/privacy-policy">analytics privacy page</Link>{' '}
          explains the data collected.
        </Typography>
        <Typography component="p">
          Turn off Site analytics in <Link component={RouterLink} to="/settings">Settings</Link>{' '}
          to stop future analytics from this browser. This does not delete earlier
          analytics or stop requests needed to deliver the site.
        </Typography>
        <Typography component="p">
          Besides page views, the site counts a short list of named events: a
          match starting or ending, the soul offer, an ad break, an issue opened
          in the reader, the reading mode, a comic link opened from the wiki, a
          download, and a page error. They carry the outcome or the item, never a
          name or an identifier, and the same toggle stops them.
        </Typography>
        <Typography component="p">
          The fonts are served from this site, not from a font service. Hosting
          requests send technical information, including your IP address, to
          Vercel so it can deliver the pages. See <Link href="https://vercel.com/legal/privacy-notice">Vercel's privacy notice</Link>.
          Its servers may be outside your country.
        </Typography>
      </SupportSection>

      <SupportSection title="About the ads">
        <Typography component="p">
          HERO CORP's in-game ads are fictional and selected by the game. They
          would like your continued service. We do not sell your personal
          information or use an advertising network to target you here.
        </Typography>
      </SupportSection>

      <SupportSection title="If you write to us">
        <Typography component="p">
          Email sends us your address and whatever you include. We use that to
          answer you and handle the issue, with our email provider processing the
          message. Messages may remain in the inbox after the conversation ends.
          You can ask us to delete them; some records may need to be kept for
          legal obligations. We may disclose information when required by law.
        </Typography>
      </SupportSection>

      <SupportSection title="Questions and choices">
        <Typography component="p">
          kev.studio operates this site. For privacy questions or
          requests to access, correct, or delete information, email{' '}
          <Link href="mailto:kevin@neverdieguy.com">kevin@neverdieguy.com</Link>.
          Your rights depend on where you live; we will handle requests under
          the law that applies.
        </Typography>
        <Typography component="p">
          The site is not intended for children under 13. If a child has sent us
          personal information, contact us so we can address it. We will update
          the date on this page when the policy changes and provide additional
          notice when required.
        </Typography>
      </SupportSection>
    </SupportPage>
  );
}
