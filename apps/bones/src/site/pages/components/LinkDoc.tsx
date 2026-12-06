import { Link as RouterLink } from 'react-router-dom';
import { Link } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Body } from '../../docs/type';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

export function LinkDoc() {
  const entry = entryFor('link', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Link"
      lead="Text that goes somewhere. It is the info blue, underlined on hover, and it takes either an href or a routing component with a destination."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="Link"
              controls={[
                { prop: 'children', label: 'Text', type: 'text', value: 'Read the wiki', children: true },
                { prop: 'href', type: 'text', value: 'https://neverdieguy.com/wiki' },
              ]}
              render={(v) => <Body>See <Link href={String(v.href) || '#'}>{String(v.children) || 'this link'}</Link> for more.</Body>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>One look. The Figma set draws five states, default, hover, focus, active and visited, and the browser supplies them here. What varies is the destination: an anchor for a URL, or a routing component for a path inside the app.</Prose>
              <Canvas label="href, an anchor" column>
                <Body>The full book is free to read at <Link href="https://neverdieguy.com/read">neverdieguy.com/read</Link>.</Body>
              </Canvas>
              <Canvas label="component and to, a router link" column>
                <Body>Back to <Link component={RouterLink} to="/components">all components</Link>.</Body>
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'children', type: 'ReactNode', description: 'The link text. Say where it goes.', required: true },
              { name: 'href', type: 'string', description: 'A URL. Renders an anchor.' },
              { name: 'component', type: 'ElementType', description: 'A routing component such as react-router Link. Required together with to.' },
              { name: 'to', type: 'string', description: 'The router destination. Only valid with component.' },
              { name: 'onClick', type: '() => void', description: 'Runs before navigation; for tracking, not for replacing the destination.' },
              { name: 'sx', type: 'SxProps', description: 'Layout only. The color is the system\'s.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Link the words that name the destination: the Point Pleasant Disaster, all components.', dont: "Don't link here, this or click." },
                { do: 'Use a Link in prose and a Button for an action.', dont: "Don't style a Link as a button or a Button as a link." },
                { do: 'Give a link to another site a real href.', dont: "Don't use onClick alone; a link with no destination is a button." },
              ]} />
              <Prose>The wiki's own links are blue for the same reason as here; a visited article turns the quieter shade in Figma's Visited state.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders an anchor with a real destination, so it appears in a screen reader\'s links list and opens in a new tab on request.',
              'The info blue on the dark backgrounds clears 4.5 to 1; hover adds the underline so color is not the only cue.',
              'Link text is read on its own out of context, so it must name the destination.',
            ]} />
          ),
        },
      ]}
    />
  );
}
