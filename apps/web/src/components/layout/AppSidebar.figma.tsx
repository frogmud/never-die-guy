/**
 * Code Connect mappings for the app's AppSidebar, which is two BONES components:
 *
 * - "Nav Rail" (node 49:6073), the desktop rail. `Expanded` is the code's
 *   `expanded`: True is the open rail (140 wide), False the narrow one (58).
 *   `Current` (None, Comic, Play, Wiki) is which row is the page; the code
 *   reads that from the route, so it is not a prop.
 * - "Drawer / Mobile" (node 455:1591), the phone drawer: the same component with
 *   `isMobile`, opened by the top bar's menu button. No Figma properties.
 *
 * Excluded from the app's tsc build (see tsconfig.json); parsed by the Code
 * Connect CLI via figma.config.json.
 */
import figma from '@figma/code-connect';
import { AppSidebar } from './AppSidebar';

figma.connect(AppSidebar, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=49-6073', {
  props: {
    expanded: figma.enum('Expanded', {
      True: true,
      False: false,
    }),
  },
  example: ({ expanded }) => <AppSidebar expanded={expanded} />,
});

figma.connect(AppSidebar, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=455-1591', {
  example: () => <AppSidebar expanded isMobile mobileOpen onMobileClose={() => {}} />,
});
