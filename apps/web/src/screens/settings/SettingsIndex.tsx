import { Link as RouterLink } from 'react-router-dom';
import { Link, Typography } from '@mui/material';
import { SupportPage, SupportSection } from '../../components/SupportPage';
import { AdPreview } from './AdPreview';
import { useSettings } from '../../contexts/SettingsContext';
import { AudioSection } from './sections/Audio';
import { AccessibilitySection } from './sections/Accessibility';
import { SettingToggle } from './SettingToggle';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';
import { isInstalled } from '../../utils/installed';
import { copyrightLine } from '../../data/publisher';

export function SettingsIndex() {
  usePageTitle(PAGE_TITLES.settings);
  const { analyticsEnabled, setAnalyticsEnabled } = useSettings();

  return (
    <SupportPage title="Settings" intro="A few things you can change. Your choices stay in this browser.">
      <AudioSection />
      <AccessibilitySection />
      <SupportSection title="Privacy">
        <SettingToggle label="Site analytics" description="Page views and a short list of named events, so we can see what gets used. Turn this off to stop them from this browser."
          checked={analyticsEnabled} onChange={setAnalyticsEnabled} />
        <Typography component="p" sx={{ mt: 2 }}>
          Your reading place and bookmarks stay in this browser. The{' '}
          <Link component={RouterLink} to="/privacy">privacy page</Link> explains the rest.
        </Typography>
      </SupportSection>
      <SupportSection title="Advertising">
        <Typography component="p">
          HERO CORP has booked every break in the game. These are the ads you’ll see between matches and phases.
        </Typography>
        <AdPreview />
      </SupportSection>
      {/* Installed, there is no footer and no drawer: what they linked to is here. */}
      {isInstalled() && (
        <SupportSection title="About">
          <ul>
            <li><Link component={RouterLink} to="/about">About Never Die Guy</Link></li>
            <li><Link component={RouterLink} to="/credits">Credits</Link></li>
            <li><Link component={RouterLink} to="/help">Help</Link></li>
            <li><Link component={RouterLink} to="/terms">Terms</Link></li>
            <li><Link component={RouterLink} to="/privacy">Privacy</Link></li>
          </ul>
          <Typography component="p">{copyrightLine()}. Version {__APP_VERSION__}.</Typography>
        </SupportSection>
      )}
      <Typography component="p" sx={{ mt: 4 }}>
        Looking for the controls? <Link component={RouterLink} to="/help">Help is here.</Link>
      </Typography>
    </SupportPage>
  );
}
