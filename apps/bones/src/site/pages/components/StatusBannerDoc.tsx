import { Box } from '@mui/material';
import { StatusBanner, type StatusBannerVariant } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const VARIANTS: StatusBannerVariant[] = ['warning', 'success', 'info'];

export function StatusBannerDoc() {
  const entry = entryFor('status-banner', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Status Banner"
      lead="A tinted line that tells the reader something about the page they are on: a spoiler warning, a saved state, a note. It stays in the flow of the page and does not pop up."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="StatusBanner"
              controls={[
                { prop: 'children', label: 'Message', type: 'text', value: 'Contains Volume 1 spoilers.', children: true },
                { prop: 'variant', type: 'select', options: VARIANTS, value: 'warning' },
              ]}
              render={(v) => (
                <Box sx={{ width: '100%' }}>
                  <StatusBanner variant={v.variant as StatusBannerVariant}>{String(v.children) || 'A message'}</StatusBanner>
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
              <Prose>Three, each a tint of its color (19 percent for the warning, 15 for the others) with a small icon disc. Warning is the brand red, so it reads as a real caution; success is green; info is the cyan secondary.</Prose>
              {VARIANTS.map((variant) => (
                <Canvas key={variant} label={`variant="${variant}"`} column>
                  <StatusBanner variant={variant}>
                    {variant === 'warning' ? 'Contains Volume 1 spoilers.' : variant === 'success' ? 'Thread archived.' : 'Nothing persists past this tab.'}
                  </StatusBanner>
                </Canvas>
              ))}
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'variant', type: "'warning' | 'success' | 'info'", description: 'The color and the default icon.', required: true },
              { name: 'children', type: 'ReactNode', description: 'The message. One sentence.', required: true },
              { name: 'icon', type: 'ReactNode', description: 'Replaces the default icon in the disc.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Put it at the top of the thing it describes and leave it there.', dont: "Don't animate it in or dismiss it on a timer." },
                { do: 'Write one sentence with a period.', dont: "Don't put a button inside it. If there is an action, place a Button after the banner." },
                { do: 'Use warning for a cost or a spoiler, success for a done thing, info for a fact.', dont: "Don't use warning for emphasis; red means it costs something." },
              ]} />
              <Prose>The wiki's spoiler line under an article title is this banner in words alone: the same message, in the hatnote style. Use the banner where a page needs the color to be noticed.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders a plain box in the page flow. When a banner appears after load, wrap it in a status region so a screen reader announces it.',
              'The message does the work; the icon and the tint repeat it. Never let color be the only signal.',
              'The tint is under 20 percent, so the text sits on a near-dark surface and keeps its full contrast.',
            ]} />
          ),
        },
      ]}
    />
  );
}
