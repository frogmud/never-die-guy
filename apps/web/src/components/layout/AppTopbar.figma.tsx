/**
 * Code Connect mapping: BONES "Top Bar Mobile" (node 57:17) <-> the app's AppTopbar.
 * The bar renders on a phone only (`isMobile`); its menu button opens the phone
 * drawer. No Figma properties to map. Excluded from the app's tsc build (see
 * tsconfig.json); parsed by the Code Connect CLI via figma.config.json.
 */
import figma from '@figma/code-connect';
import { AppTopbar } from './AppTopbar';

figma.connect(AppTopbar, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=57-17', {
  example: () => <AppTopbar isMobile onMenuClick={() => {}} />,
});
