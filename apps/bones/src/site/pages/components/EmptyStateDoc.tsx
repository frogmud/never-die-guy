import { Box, Chip as MuiChip, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { Button, EmptyState, type JawMotion } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const JAWS = ['speak', 'gape', 'still'] as const;

/** The Diepedia's suggestions: three articles with a drawing, as small link chips. */
const SUGGESTIONS = (
  <>
    <Typography component="span" variant="body2" sx={{ color: tokens.colors.text.secondary }}>Try</Typography>
    {['Never Die Guy', 'HERO CORP', 'Throw Bones'].map((label) => (
      <MuiChip key={label} label={label} clickable sx={{ height: 28, borderRadius: 999, bgcolor: tokens.colors.background.elevated, color: tokens.colors.text.primary }} />
    ))}
  </>
);

export function EmptyStateDoc() {
  const entry = entryFor('empty-state', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Empty State"
      lead="A list or a table with nothing in it. The skull from the mark with a jaw under it, one line of what is missing and, where there is a way out, one button. The mark does the work an illustration would, so no empty list needs a drawing of its own."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="EmptyState"
              controls={[
                { prop: 'message', type: 'text', value: 'Nothing saved yet' },
                { prop: 'detail', type: 'text', value: 'Choose Save at the end of an article.' },
                { prop: 'jaw', type: 'select', options: JAWS, value: 'speak' },
                { prop: 'action', type: 'boolean', value: true },
                { prop: 'direction', type: 'select', options: ['column', 'row'] as const, value: 'column' },
                { prop: 'suggestions', type: 'boolean', value: false },
              ]}
              render={(v) => (
                <Box sx={{ width: '100%' }}>
                  <EmptyState
                    message={String(v.message)}
                    detail={String(v.detail) || undefined}
                    jaw={v.jaw as JawMotion}
                    direction={v.direction as 'column' | 'row'}
                    suggestions={v.suggestions ? SUGGESTIONS : undefined}
                    action={v.action ? <Button variant="outlined" size="small">Browse the Diepedia</Button> : undefined}
                  />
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
              <Prose>The jaw moves once, when the state arrives, and then holds still. Speak is three short bites, for a state with something to say. Gape drops and hangs a beat, for a search that found nothing. Still does not move. Change the jaw on the same skull and it bites again.</Prose>
              <Canvas label="speak, with a way to fill the list" column>
                <EmptyState message="Nothing saved yet" detail="Choose Save at the end of an article, or bookmark a page in the reader." action={<Button variant="outlined" size="small">Browse the Diepedia</Button>} />
              </Canvas>
              <Canvas label="gape, for a search with no match, with places to go instead" column>
                <EmptyState jaw="gape" message="No articles match “asdas”" action={<Button variant="outlined" size="small">Clear search</Button>} suggestions={SUGGESTIONS} />
              </Canvas>
              <Canvas label="still, with nothing to do about it" column>
                <EmptyState jaw="still" message="No articles in this view" />
              </Canvas>
              <Prose>In a table the rows are read across, so the empty state lies on its side: the skull beside the words, the words set left. The Diepedia's index turns it when the reader switches from cards to the table.</Prose>
              <Canvas label="row, in place of a table's rows" column>
                <EmptyState direction="row" jaw="still" message="Nothing saved yet" detail="Choose Save at the end of an article, or bookmark a page in the reader." action={<Button variant="outlined" size="small">Browse the Diepedia</Button>} />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'message', type: 'ReactNode', description: 'What is missing: one line, no full stop.' },
              { name: 'detail', type: 'ReactNode', description: 'The way to fill it, a sentence.' },
              { name: 'action', type: 'ReactNode', description: 'One button or link: the way out.' },
              { name: 'suggestions', type: 'ReactNode', description: 'A few places to go instead, under the action: small link chips. The Diepedia offers three articles with a drawing.' },
              { name: 'jaw', type: "'speak' | 'gape' | 'still'", default: "'speak'", description: 'The motion on arrival.' },
              { name: 'size', type: 'number', default: '56', description: "The skull's width in pixels." },
              { name: 'replay', type: 'number | string', default: '0', description: 'Change it to move the jaw again under the same skull: the Diepedia does when the view switches or the suggestions are drawn again.' },
              { name: 'direction', type: "'column' | 'row'", default: "'column'", description: 'The skull over the words, or beside them in place of a table\'s rows.' },
              { name: 'sx', type: 'SxProps', description: 'Layout, or less room around it in a small panel.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Say what is missing in the reader\'s words, and name the words of a search that found nothing.', dont: "Don't apologise or explain the system. One line, then the way out." },
                { do: 'Offer the one action that fixes it: clear the search, or go where the list gets filled. A few suggestion chips under it may offer somewhere to go instead.', dont: "Don't offer two buttons. If there is nothing to do, leave the action off and keep the jaw still." },
                { do: 'Draw it in place of the rows, without a header row over nothing.', dont: "Don't run the jaw on hover or in a loop. It answers the list changing, never the pointer." },
              ]} />
              <Prose>Data Table draws this for its empty state. The Diepedia's index uses it for an empty Saved tab, an empty view and a search with no match, each with three suggested articles.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'The skull is decoration and hidden from assistive technology; the message and the detail are real text.',
              'The action is an ordinary button or link, in the tab order where the rows would have been.',
              'With reduced motion set, in the system or by the host, the jaw stays shut.',
              'The message is text.primary and the detail text.secondary on paper; both clear 4.5 to 1.',
            ]} />
          ),
        },
      ]}
    />
  );
}
