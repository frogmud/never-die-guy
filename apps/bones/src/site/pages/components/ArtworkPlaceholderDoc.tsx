import { Box } from '@mui/material';
import { ArtworkPlaceholder } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Body } from '../../docs/type';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const RATIOS = ['4 / 3', '1 / 1', '3 / 4'] as const;

export function ArtworkPlaceholderDoc() {
  const entry = entryFor('artwork-placeholder', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Artwork Placeholder"
      lead="The empty image. A dashed box that names the art still to come, so a hole in a page says what fills it. It carries no art of its own, and swapping in the real image later touches nothing around it."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="ArtworkPlaceholder"
              controls={[
                { prop: 'eyebrow', type: 'text', value: 'Page 17' },
                { prop: 'label', type: 'text', value: "Keith's top hat" },
                { prop: 'note', type: 'text', value: '' },
                { prop: 'ratio', type: 'select', options: RATIOS, value: '4 / 3' },
              ]}
              render={(v) => (
                <Box sx={{ width: 220 }}>
                  <ArtworkPlaceholder eyebrow={String(v.eyebrow) || undefined} label={String(v.label) || undefined} note={String(v.note) || undefined} ratio={String(v.ratio)} />
                </Box>
              )}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Three ratios in the Figma set; in code the ratio is any CSS aspect ratio. With fill it covers a positioned parent instead, which is how it stands in for a reader page.</Prose>
              <Canvas label="ratio">
                {RATIOS.map((ratio) => (
                  <Box key={ratio} sx={{ width: 160 }}>
                    <ArtworkPlaceholder ratio={ratio} eyebrow={`ratio ${ratio}`} label="Keith's top hat" />
                  </Box>
                ))}
              </Canvas>
              <Canvas label="beside its caption, the wiki's equipment row">
                <Box sx={{ width: 180, flexShrink: 0 }}><ArtworkPlaceholder eyebrow="Page 17" label="Keith's respirator" /></Box>
                <Body sx={{ maxWidth: '40ch' }}><strong>Respirator.</strong> Worn over his face or at his neck.</Body>
              </Canvas>
              <Canvas label="a note of its own">
                <Box sx={{ width: 220 }}><ArtworkPlaceholder eyebrow="Issue 3" label="12" note="This page could not load." /></Box>
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'label', type: 'string', description: 'What belongs here, as the person filling it will look for it: the subject, or a page number.' },
              { name: 'eyebrow', type: 'string', description: 'A small line over the label: the page, the issue, the volume.' },
              { name: 'note', type: 'ReactNode', default: "'Artwork to come'", description: 'The state line under the label.' },
              { name: 'ratio', type: 'string', default: "'4 / 3'", description: 'The CSS aspect ratio of the box. Ignored with fill.' },
              { name: 'fill', type: 'boolean', default: 'false', description: 'Cover the nearest positioned parent instead of sizing itself.' },
              { name: 'decorative', type: 'boolean', default: 'false', description: 'Hide from assistive technology when the box only repeats text beside it.' },
              { name: 'children', type: 'ReactNode', description: 'An action under the note, such as a retry button.' },
              { name: 'className', type: 'string', description: 'For a host stylesheet to size the lines by context; the children keep plain span, strong and p tags.' },
              { name: 'sx', type: 'SxProps', description: 'Layout, or a background that matches a darker host.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Name the subject in the label and the page in the eyebrow, so the hole is a to-do.', dont: "Don't ship an empty box with no label. A blank says nothing about what is missing." },
                { do: 'Keep the note as the state: Artwork to come, Loading, This page could not load.', dont: "Don't put the caption in the note; the caption lives beside the box." },
                { do: 'Give it the same box the real image will have, so the swap is invisible.', dont: "Don't size the placeholder differently from the art it stands in for." },
              ]} />
              <Prose>The wiki's gallery slots, the Equipment rows and the reader's unreleased pages are all this component. The creator packages the art and fills each hole by hand; the placeholder is how he finds them.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'The eyebrow, label and note are real text, so a screen reader reads what is missing rather than an empty image.',
              'Set decorative when the same words are already beside the box, so they are not read twice.',
              'The dashed border is the border token on paper; the label is text.primary and clears 4.5 to 1.',
            ]} />
          ),
        },
      ]}
    />
  );
}
