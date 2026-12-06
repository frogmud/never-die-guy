/**
 * Code Connect mapping: BONES "Footer" (node 57:15) <-> the app's AppFooter.
 * The Figma component has no properties and the code takes no props: the links
 * and the version are the footer's own. Excluded from the app's tsc build (see
 * tsconfig.json); parsed by the Code Connect CLI via figma.config.json.
 */
import figma from '@figma/code-connect';
import { AppFooter } from './AppFooter';

figma.connect(AppFooter, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=57-15', {
  example: () => <AppFooter />,
});
