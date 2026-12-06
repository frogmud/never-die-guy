/**
 * The icon set: the glyphs of the Icons component set in the Figma file,
 * drawn here by the modules of @mui/icons-material the apps import. The list
 * is icons.generated.ts, written from the snapshot of the Figma file, so an
 * icon added to the set appears here on the next run of scripts/bones/icons.mjs.
 */

import { useMemo, useState } from 'react';
import { Box, InputBase, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/SearchSharp';
import { tokens } from '@neverdieguy/tokens';
import { Chip } from '@neverdieguy/ui';
import { CodeBlock } from '../../docs/CodeBlock';
import { DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Body, mono } from '../../docs/type';
import { ICONS } from './icons.generated';

const IMPORT = `import ArrowBackSharp from '@mui/icons-material/ArrowBackSharp';

<ArrowBackSharp fontSize="small" />`;

function Set() {
  const [query, setQuery] = useState('');
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s+/g, '_');
    return q ? ICONS.filter((i) => i.name.includes(q)) : ICONS;
  }, [query]);
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, height: 40, maxWidth: 360, mb: 1.5, borderRadius: `${tokens.radius.md}px`, bgcolor: tokens.colors.background.paper, border: `1px solid ${tokens.colors.border}`, '&:focus-within': { borderColor: tokens.colors.text.secondary } }}>
        <SearchIcon aria-hidden sx={{ fontSize: 18, color: tokens.colors.text.disabled }} />
        <InputBase value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search icons" inputProps={{ 'aria-label': 'Search icons by name' }} sx={{ flex: 1, fontSize: '0.875rem' }} />
      </Box>
      <Typography role="status" sx={{ ...mono, fontSize: '0.75rem', color: tokens.colors.text.disabled, mb: 2 }}>
        {shown.length === ICONS.length ? `${ICONS.length} icons` : `${shown.length} of ${ICONS.length}`}
      </Typography>
      {shown.length === 0 ? (
        <Body>No icon is named that.</Body>
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))', gap: 1 }}>
          {shown.map(({ name, Icon }) => (
            <Box component="li" key={name} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, px: 1, py: 2, borderRadius: `${tokens.radius.md}px`, border: `1px solid ${tokens.colors.border}`, bgcolor: tokens.colors.background.paper }}>
              <Icon aria-hidden sx={{ fontSize: 20 }} />
              <Typography sx={{ ...mono, fontSize: '0.6875rem', textAlign: 'center', overflowWrap: 'anywhere' }}>{name}</Typography>
            </Box>
          ))}
        </Box>
      )}
    </>
  );
}

export function Icons() {
  return (
    <DocPage
      eyebrow="Raw assets"
      title="Icons"
      lead="Material icons in the Sharp cut, drawn at 20px. The set is the part of Material the apps use, kept as one component set in the Figma library and imported one module at a time in code."
      meta={<><Chip label="@mui/icons-material" variant="outline" /><Chip label={`${ICONS.length} icons`} variant="outline" /></>}
      sections={[
        { id: 'set', title: 'The set', content: <Set /> },
        {
          id: 'use',
          title: 'In code',
          content: (
            <>
              <Prose>An icon's module is its name in PascalCase with Sharp after it: arrow_back is ArrowBackSharp. Import the one module, never the package's index, so a page carries only the glyphs it draws.</Prose>
              <CodeBlock code={IMPORT} />
            </>
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <Guidance pairs={[
              { do: 'Give an icon that stands alone a label: an Icon Button takes aria-label.', dont: "Don't leave a lone glyph to explain itself. Hide it from assistive technology when words sit beside it." },
              { do: 'Let an icon take the color of the text around it.', dont: "Don't color an icon to decorate. Color says a state, as it does for text." },
              { do: 'Add a glyph to the Figma set when a screen needs a new one, then run the script.', dont: "Don't mix cuts. Sharp is the set; Rounded or Outlined beside it reads as a mistake." },
            ]} />
          ),
        },
      ]}
    />
  );
}
