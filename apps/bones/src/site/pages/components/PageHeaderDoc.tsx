import { Box } from '@mui/material';
import { Button, PageHeader } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const noop = () => undefined;

export function PageHeaderDoc() {
  const entry = entryFor('page-header', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Page Header"
      lead="The top of a page: a breadcrumb trail, the title, and one action on the right. It is the first thing on a screen after the chrome."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="PageHeader"
              controls={[
                { prop: 'title', type: 'text', value: 'Diepedia' },
              ]}
              render={(v) => <Box sx={{ width: '100%' }}><PageHeader title={String(v.title) || 'Title'} breadcrumbs={[{ label: 'Wiki', onClick: noop }, { label: 'Characters' }]} action={<Button variant="outlined" size="small">Read comic</Button>} /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Breadcrumb shown or hidden and an action or none, the Figma matrix.</Prose>
              <Canvas label="title alone" column><PageHeader title="Settings" /></Canvas>
              <Canvas label="breadcrumbs" column><PageHeader title="Keith Man" breadcrumbs={[{ label: 'Wiki', onClick: noop }, { label: 'Characters', onClick: noop }, { label: 'Keith Man' }]} /></Canvas>
              <Canvas label="action" column><PageHeader title="B's Hits" action={<Button variant="contained" size="small">Checkout</Button>} /></Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'title', type: 'string', description: 'The page, as its h1.', required: true },
              { name: 'breadcrumbs', type: '{ label: string; onClick?: () => void }[]', description: 'The trail above the title. A crumb with onClick is a link; the last one is usually static.' },
              { name: 'action', type: 'ReactNode', description: 'One small Button on the right.' },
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
                { do: 'Use it once, at the top of a page.', dont: "Don't put a Page Header inside a panel or a card." },
                { do: 'Make the last crumb the page itself, without a link.', dont: "Don't link the current page to itself." },
                { do: 'Keep the action to the one thing most readers come to do.', dont: "Don't put a row of buttons in the header." },
              ]} />
              <Prose>The wiki's article pages use a breadcrumb of their own in prose; the shop and the Diepedia table use this component.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'The title renders as the h1, so use one per page.',
              'Crumbs with onClick render as buttons; give the trail a navigation landmark around it when the page has other navigation.',
              'The separators are decorative glyphs, hidden from assistive technology.',
            ]} />
          ),
        },
      ]}
    />
  );
}
