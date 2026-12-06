import { useCallback, useRef } from 'react';
import { Analytics, type BeforeSend } from '@vercel/analytics/react';
import { useSettings } from '../contexts/SettingsContext';
import { setAnalyticsConsent } from '../analytics';

export function SiteAnalytics() {
  const { analyticsEnabled } = useSettings();
  const enabled = useRef(analyticsEnabled);
  const hasLoaded = useRef(false);
  enabled.current = analyticsEnabled;
  setAnalyticsConsent(analyticsEnabled);
  if (analyticsEnabled) hasLoaded.current = true;

  // The script survives React unmounting. Keep its callback live so opting out
  // stops future events even when analytics was already loaded on this page.
  const beforeSend = useCallback<BeforeSend>(event => enabled.current ? event : null, []);
  return hasLoaded.current ? <Analytics beforeSend={beforeSend} /> : null;
}
