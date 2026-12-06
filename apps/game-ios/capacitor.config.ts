/**
 * The iPhone app: a Capacitor shell over the web build's `ios` target
 * (apps/web/vite.offline.config.ts, NDG_TARGET=ios). The app carries its own
 * files and runs with no connection: there is no `server.url`, and
 * test/shell.test.ts fails if one appears (November 21, 2026).
 *
 * The bundle identifier and the name under the icon are the creator's. Until
 * he gives them they are the placeholders in Identity.xcconfig, which
 * Xcode reads for the build and this file reads for Capacitor, so each is
 * typed once.
 *
 * NEVER DIE GUY
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CapacitorConfig } from '@capacitor/cli';

const identity = readFileSync(join(__dirname, 'Identity.xcconfig'), 'utf8');
const setting = (name: string): string => {
  const line = new RegExp(`^${name}\\s*=\\s*(.+)$`, 'm').exec(identity);
  if (!line) throw new Error(`Identity.xcconfig has no ${name}`);
  return line[1].trim();
};

const config: CapacitorConfig = {
  appId: setting('NDG_BUNDLE_IDENTIFIER'),
  appName: setting('NDG_DISPLAY_NAME'),
  webDir: '../web/dist/ios',
  ios: {
    // The page draws under the status bar and the home indicator and insets itself with env(safe-area-inset-*).
    contentInset: 'never',
    // The site's ground, so nothing flashes between the launch screen and the first paint.
    backgroundColor: '#0a0a0a',
    // A long press on the footer's link opens no preview card over the game.
    allowsLinkPreview: false,
  },
};

export default config;
