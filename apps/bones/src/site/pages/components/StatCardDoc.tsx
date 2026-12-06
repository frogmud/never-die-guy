import StarIcon from '@mui/icons-material/StarSharp';
import { StatCard } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

export function StatCardDoc() {
  const entry = entryFor('stat-card', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Stat Card"
      lead="One number and what it counts, on a paper card. Runs, heroes, a session best. The label sits 4 under it in sentence case, secondary rather than disabled, because it is a number's caption and active information."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="StatCard"
              controls={[
                { prop: 'value', type: 'text', value: '142' },
                { prop: 'label', type: 'text', value: 'Matches' },
              ]}
              render={(v) => <StatCard value={String(v.value) || '0'} label={String(v.label) || undefined} />}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>The Figma set has two: the value with its label, and the bare number. In code the second is a Stat Card without a label. An icon can sit before the value.</Prose>
              <Canvas label="value and label">
                <StatCard value="3" label="Heroes" />
                <StatCard value="42" label="Session best" />
              </Canvas>
              <Canvas label="value alone">
                <StatCard value="142" />
              </Canvas>
              <Canvas label="icon">
                <StatCard value="7" label="Favorites" icon={<StarIcon />} />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'value', type: 'string | number', description: 'The number. Format it before passing it: 1,204 not 1204.', required: true },
              { name: 'label', type: 'string', description: 'What the number counts. Rendered in sentence case under the value; omit it for the bare number.' },
              { name: 'icon', type: 'ReactNode', description: 'A glyph before the value, in the brand red.' },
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
                { do: 'Show a number the reader will compare or come back to.', dont: "Don't use it for a value that changes every second; that is the felt's job." },
                { do: 'Keep the label to one or two words: Runs, Session best.', dont: "Don't write a sentence as the label." },
                { do: 'Put several Stat Cards in one grid at the same width.', dont: "Don't mix Stat Cards with text cards in the same row." },
              ]} />
              <Prose>The match-over card at /play is a row of these: five rounds, the totals, the session best.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'The value is read before the label, so a screen reader hears "142, matches". Keep the label a noun.',
              'The label is a word in sentence case; nothing in the system shouts.',
              'The icon is decorative; the label carries the meaning.',
            ]} />
          ),
        },
      ]}
    />
  );
}
