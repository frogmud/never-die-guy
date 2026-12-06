/**
 * The line under a component's lead: the package, the group, the state, and
 * the name of its component in the BONES Figma library. The name is a link
 * once the library is on Community; until then it is plain text, because the
 * working file is private and a link to it would open on a login.
 */

import { Box } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNewSharp';
import { tokens } from '@neverdieguy/tokens';
import { Chip, Link } from '@neverdieguy/ui';
import { FIGMA_LIBRARY } from '../../content';
import type { ComponentEntry } from '../../nav';

export function ComponentMeta({ entry }: { entry: ComponentEntry }) {
  return (
    <>
      <Chip label="@neverdieguy/ui" variant="outline" />
      <Chip label={entry.group} variant="outline" />
      <Chip label="Stable" variant="solid" color="success" />
      <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: '0.875rem', color: tokens.colors.text.secondary }}>
        {FIGMA_LIBRARY ? (
          <>
            <Link href={FIGMA_LIBRARY}>{entry.figma} in the Figma library</Link>
            <OpenInNewIcon aria-hidden sx={{ fontSize: 14, color: tokens.colors.text.disabled }} />
          </>
        ) : (
          <>{entry.figma} in the Figma library</>
        )}
      </Box>
    </>
  );
}

export const entryFor = (slug: string, all: ComponentEntry[]) => {
  const entry = all.find((c) => c.slug === slug);
  if (!entry) throw new Error(`No component registered as ${slug}`);
  return entry;
};
