import { Box } from '@mui/material';
import StarIcon from '@mui/icons-material/StarSharp';
import { Button, SectionHeader } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const VARIANTS = ['h5', 'h6', 'subtitle1', 'subtitle2'] as const;

export function SectionHeaderDoc() {
  const entry = entryFor('section-header', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Section Header"
      lead="A title and a subtitle for a run of content, with room for an icon before and an action after. It heads a section of a page; Card Header heads a card."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="SectionHeader"
              controls={[
                { prop: 'title', type: 'text', value: 'Keep reading' },
                { prop: 'subtitle', type: 'text', value: 'Return to the person who keeps trying to stop the delivery.' },
                { prop: 'variant', type: 'select', options: VARIANTS, value: 'h5' },
              ]}
              render={(v) => <Box sx={{ width: '100%' }}><SectionHeader title={String(v.title) || 'Title'} subtitle={String(v.subtitle) || undefined} variant={v.variant as (typeof VARIANTS)[number]} /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Subtitle shown or hidden and an action or none, the Figma matrix. The variant prop picks the title's type size.</Prose>
              <Canvas label="title alone" column><SectionHeader title="Sources" /></Canvas>
              <Canvas label="with a subtitle and an action" column>
                <SectionHeader title="Keep reading" subtitle="Four articles, chosen by hand." action={<Button variant="text" size="small">Browse all</Button>} />
              </Canvas>
              <Canvas label="with an icon" column><SectionHeader title="Favorites" icon={<StarIcon />} /></Canvas>
              <Canvas label="variant" column>
                {VARIANTS.map((variant) => <SectionHeader key={variant} title={`Title in ${variant}`} variant={variant} />)}
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'title', type: 'string', description: 'The section, in sentence case.', required: true },
              { name: 'subtitle', type: 'string', description: 'One line under it, in the secondary color.' },
              { name: 'icon', type: 'ReactNode', description: 'A glyph before the title.' },
              { name: 'action', type: 'ReactNode', description: 'A small Button or Link on the right.' },
              { name: 'variant', type: "'h5' | 'h6' | 'subtitle1' | 'subtitle2'", default: "'h5'", description: 'The title size. h5 for a page section, h6 inside a panel.' },
              { name: 'sx', type: 'SxProps', description: 'Layout only.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Head each run of content on a page with one, at the same variant down the page.', dont: "Don't put a Section Header inside a card; that is Card Header." },
                { do: 'Keep the subtitle to a sentence.', dont: "Don't put a paragraph in the subtitle." },
                { do: 'Use one action, a small text or outlined Button.', dont: "Don't put a Contained button in a header." },
              ]} />
              <Prose>The wiki's Keep reading and the shop's Boo G's Specials are Section Headers.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'The title renders as an h5 or h6 element by MUI\'s mapping (the subtitle variants map to h6), so it joins the heading outline. Keep the order sensible: one h1, then these.',
              'The subtitle is a paragraph, not part of the heading, so a heading list stays short.',
              'The icon is decorative; the title carries the meaning.',
            ]} />
          ),
        },
      ]}
    />
  );
}
