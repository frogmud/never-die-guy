/**
 * Code Connect mapping: BONES "Marquee Sign" (node 318:928) <-> the app's MarqueeSign.
 * The `Title`, `Subtitle` and `From` text layers are the code's `title`, `sub` and
 * `caption`. No Figma properties; `heading` and `small` are code-only. Excluded
 * from the app's tsc build (see tsconfig.json); parsed by the Code Connect CLI via
 * figma.config.json.
 */
import figma from '@figma/code-connect';
import { MarqueeSign } from './MarqueeSign';

figma.connect(MarqueeSign, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=318-928', {
  props: {
    title: figma.textContent('Title'),
    sub: figma.textContent('Subtitle'),
    caption: figma.textContent('From'),
  },
  example: ({ title, sub, caption }) => <MarqueeSign title={title} sub={sub} caption={caption} />,
});
