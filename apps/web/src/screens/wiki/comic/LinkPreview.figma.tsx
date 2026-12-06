/**
 * Code Connect mapping: BONES "Link Preview" (node 361:1168) <-> the app's LinkPreview.
 * One LinkPreview serves a whole article: it watches the links under `root` and
 * picks the card from the link hovered, so the Figma `Kind` variant (Reader,
 * Wiki, External) is not a prop and is not mapped. Excluded from the app's tsc
 * build (see tsconfig.json); parsed by the Code Connect CLI via figma.config.json.
 */
import figma from '@figma/code-connect';
import { LinkPreview } from './LinkPreview';

figma.connect(LinkPreview, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=361-1168', {
  example: () => <LinkPreview root={articleRef} thumbnailFor={thumbnailFor} />,
});
