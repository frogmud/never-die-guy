import { BaseCard, type BaseCardSurface } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Body, CardTitle } from '../../docs/type';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const SURFACES: BaseCardSurface[] = ['paper', 'elevated'];

export function BaseCardDoc() {
  const entry = entryFor('base-card', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Base Card"
      lead="The blank surface everything else sits on. Two tones, paper and elevated, a hairline border and the large radius. It has no header, no rule and no accent; those are added by the things placed on it."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="BaseCard"
              controls={[
                { prop: 'children', label: 'Content', type: 'text', value: 'Session best 42', children: true },
                { prop: 'surface', type: 'select', options: SURFACES, value: 'paper' },
                { prop: 'hover', type: 'boolean', value: false },
              ]}
              render={(v) => (
                <BaseCard surface={v.surface as BaseCardSurface} hover={Boolean(v.hover)} sx={{ minWidth: 240 }}>
                  <Body>{String(v.children) || 'A card'}</Body>
                </BaseCard>
              )}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Paper sits on the default background and is the card you reach for. Elevated is one step lighter, for a card on top of paper: a menu, a preview, a popover.</Prose>
              <Canvas label='surface="paper" and surface="elevated"'>
                {SURFACES.map((surface) => (
                  <BaseCard key={surface} surface={surface} sx={{ minWidth: 200 }}>
                    <CardTitle>{surface[0].toUpperCase() + surface.slice(1)}</CardTitle>
                    <Body>The {surface} tone.</Body>
                  </BaseCard>
                ))}
              </Canvas>
              <Canvas label="hover, for a card that is a link">
                <BaseCard hover sx={{ minWidth: 200 }}><Body>A red border on hover.</Body></BaseCard>
              </Canvas>
              <Canvas label="padding, in spacing units">
                <BaseCard padding={1}><Body>padding 1</Body></BaseCard>
                <BaseCard padding={3}><Body>padding 3, the default</Body></BaseCard>
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'children', type: 'ReactNode', description: 'What sits on the card.', required: true },
              { name: 'surface', type: "'paper' | 'elevated'", default: "'paper'", description: 'The tone. Elevated for a card on top of paper.' },
              { name: 'hover', type: 'boolean', default: 'false', description: 'A red border on hover, at once, for a card that opens something. Pair it with onClick or wrap the card in a link.' },
              { name: 'padding', type: 'number', default: '3', description: 'Inner padding in spacing units of 8px.' },
              { name: 'onClick', type: '() => void', description: 'Makes the whole card the target.' },
              { name: 'sx', type: 'SxProps', description: 'Layout only: width, height, a grid placement.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Put paper on the default background and elevated on paper.', dont: "Don't stack elevated on elevated; the tones stop meaning anything." },
                { do: 'Let the card stay plain and put a Card Header or a Section Header on it.', dont: "Don't add a colored top or left rule. Accent borders are not part of the system." },
                { do: 'Use hover only when the card goes somewhere.', dont: "Don't give a card that just holds text a hover border." },
              ]} />
              <Prose>Every card on this site is a Base Card, including the one under this text's examples. Stat Card and Item Card are built on it.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'With onClick it takes the button role and a tab stop, and Enter or Space press it, with a visible focus ring. Without onClick it is a plain div.',
              'When the card is a link, wrap it in the routing Link rather than passing onClick, so it is a real anchor with a real destination.',
              'Paper and elevated are both dark; text on either uses the text tokens and clears 4.5 to 1.',
            ]} />
          ),
        },
      ]}
    />
  );
}
