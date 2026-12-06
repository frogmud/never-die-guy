import { Box } from '@mui/material';
import { BaseCard, CardHeader, Chip, InfoTooltip } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Body } from '../../docs/type';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const noop = () => undefined;

export function CardHeaderDoc() {
  const entry = entryFor('card-header', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Card Header"
      lead="The top line of a card: a title, an optional count in brackets, an info tooltip, and an external action on the right. It sits on a Base Card."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="CardHeader"
              controls={[
                { prop: 'title', type: 'text', value: 'Keep reading' },
                { prop: 'infoTooltip', type: 'text', value: '' },
              ]}
              render={(v) => (
                <BaseCard sx={{ width: '100%' }}>
                  <CardHeader title={String(v.title) || 'Title'} count={4} infoTooltip={String(v.infoTooltip) || undefined} action="external" actionTooltip="Open the wiki" onActionClick={noop} />
                  <Body>The card's content follows.</Body>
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
              <Prose>Count shown or hidden and an action or none, the Figma matrix. The action is either the external glyph or your own node.</Prose>
              <Canvas label="title alone" column><BaseCard><CardHeader title="Game feed" /></BaseCard></Canvas>
              <Canvas label="count and the external action" column>
                <BaseCard><CardHeader title="Games" count={14} action="external" actionTooltip="Open in the reader" onActionClick={noop} /></BaseCard>
              </Canvas>
              <Canvas label="info tooltip and a custom action" column>
                <BaseCard><CardHeader title="Session best" infoTooltip="The highest total this tab has seen." action={<Chip label="Live" color="success" />} /></BaseCard>
              </Canvas>
              <Canvas label="children, for a toolbar under the title" column>
                <BaseCard><CardHeader title="Items" count={3}><Box sx={{ display: 'flex', gap: 1 }}><Chip label="All" variant="outline" /><Chip label="Epic" variant="outline" color="primary" /></Box></CardHeader></BaseCard>
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'title', type: 'string', description: 'The card, in sentence case.', required: true },
              { name: 'count', type: 'number', description: 'Shown after the title in brackets: Games (14).' },
              { name: 'infoTooltip', type: 'string', description: 'A sentence behind an info glyph next to the title.' },
              { name: 'tooltipPlacement', type: 'TooltipProps[\'placement\']', description: 'Where that tooltip opens.' },
              { name: 'action', type: "'external' | ReactNode", description: 'The external glyph, or your own control, on the right.' },
              { name: 'actionTooltip', type: 'string', description: 'The label of the external action. Required with action="external".' },
              { name: 'onActionClick', type: '() => void', description: 'What the external action does.' },
              { name: 'children', type: 'ReactNode', description: 'A row under the title: filters, a search box.' },
            ]} />
          ),
        },
        {
          id: 'info-tooltip',
          title: 'Info Tooltip',
          content: (
            <>
              <Prose>The info glyph is exported on its own as InfoTooltip, for a label that needs the same aside outside a card header: a stat, a setting, a column title.</Prose>
              <Canvas label="beside a label">
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Body>Session best</Body><InfoTooltip title="The highest total this tab has seen." /></Box>
              </Canvas>
              <PropsTable rows={[
                { name: 'title', type: 'string', description: 'The sentence the tooltip shows.', required: true },
                { name: 'placement', type: "TooltipProps['placement']", description: 'Where it opens. MUI decides when omitted.' },
              ]} />
            </>
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Use it on a card that lists things, with the count.', dont: "Don't put a count on a card with one thing in it." },
                { do: 'Explain a number or a rule in the info tooltip.', dont: "Don't hide anything a reader must know in a tooltip." },
                { do: 'Use the external action for a link out of the card.', dont: "Don't use it for the card's own main action; that belongs in the card body." },
              ]} />
              <Prose>No screen on neverdieguy.com uses it today; it is the header for any card that lists things.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'The title renders as an h3, so a card joins the outline under its page and section headings.',
              'The external action is an Icon Button named by actionTooltip; always pass one.',
              'The info tooltip opens on hover and on focus, and the glyph is focusable.',
            ]} />
          ),
        },
      ]}
    />
  );
}
