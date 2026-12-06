import { DataBadge, StatusBanner, type DataBadgeColor, type DataBadgeRarity } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const RARITIES: DataBadgeRarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'unique'];
const COLORS: DataBadgeColor[] = ['primary', 'secondary', 'success', 'warning', 'error'];
const VARIANTS = ['outlined', 'filled'] as const;
const SIZES = ['sm', 'md'] as const;

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function DataBadgeDoc() {
  const entry = entryFor('data-badge', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Data Badge"
      lead="A small tag for a value that ranks: an item's rarity, a row's tier. On the rarity ramp the tier's own name is the label. Where Chip names a category, Data Badge grades a thing."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="DataBadge"
              controls={[
                { prop: 'label', type: 'text', value: 'Legendary' },
                { prop: 'rarity', type: 'select', options: RARITIES, value: 'legendary' },
                { prop: 'variant', type: 'select', options: VARIANTS, value: 'outlined' },
                { prop: 'size', type: 'select', options: SIZES, value: 'sm' },
              ]}
              render={(v) => <DataBadge label={String(v.label) || 'Label'} rarity={v.rarity as DataBadgeRarity} variant={v.variant as 'outlined' | 'filled'} size={v.size as 'sm' | 'md'} />}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>The rarity ramp in both styles, the five semantic colors for a badge that is not a rarity, and the two sizes.</Prose>
              {VARIANTS.map((variant) => (
                <Canvas key={variant} label={`rarity, variant="${variant}"`}>
                  {RARITIES.map((r) => <DataBadge key={r} label={cap(r)} rarity={r} variant={variant} />)}
                </Canvas>
              ))}
              <Canvas label="color, when there is no rarity">
                {COLORS.map((c) => <DataBadge key={c} label={cap(c)} color={c} />)}
              </Canvas>
              <Canvas label="size">
                <DataBadge label="Small" rarity="rare" size="sm" />
                <DataBadge label="Medium" rarity="rare" size="md" />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'label', type: 'string', description: 'The word. For a rarity, the tier\'s name.', required: true },
              { name: 'rarity', type: "'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'unique'", description: 'Tints the badge from the rarity ramp. When set, color is ignored.' },
              { name: 'color', type: "'primary' | 'secondary' | 'warning' | 'success' | 'error'", default: "'primary'", description: 'A semantic tint for a badge that is not a rarity.' },
              { name: 'variant', type: "'outlined' | 'filled'", default: "'outlined'", description: 'Outlined is the row default; filled is for one badge that must lead.' },
              { name: 'size', type: "'sm' | 'md'", default: "'sm'", description: 'Small in rows and lists, medium beside a title.' },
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
                { do: 'Use the tier\'s own word as the label so the color and the text agree.', dont: "Don't write a different word on a rarity color." },
                { do: 'Keep one badge per row, outlined, at the small size.', dont: "Don't stack badges in a row; the second one has nothing to rank." },
                { do: 'Use Chip for a category, Status Banner for a message.', dont: "Don't use a badge as a label or a warning." },
              ]} />
              <StatusBanner variant="info">The Figma ramp was settled as the source on September 19, 2026, and Unique joined the Figma set the same day. The package still ships the older ramp; the badge takes the new values on the next token pass with no change to its props.</StatusBanner>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
                'Renders a span in flow. It is not focusable and needs no role; the label is the content.',
                'Filled badges set near-black text on the tint. Outlined badges set the tint on paper; common and rare are the tightest pairs at the small size, so keep the label short.',
                'Say the tier in the text somewhere a screen reader meets it first, such as the row name or the table cell, and let the badge repeat it.',
            ]} />
          ),
        },
      ]}
    />
  );
}
