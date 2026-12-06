import { Chip, type ChipColor, type ChipStyle } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const STYLES: ChipStyle[] = ['solid', 'outline'];
const COLORS: ChipColor[] = ['neutral', 'primary', 'success', 'warning', 'error'];

export function ChipDoc() {
  const entry = entryFor('chip', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Chip"
      lead="A pill that names a category or a status. It is read, not pressed. Outline neutral is the quiet default and the wiki's category label; a color means a state."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="Chip"
              controls={[
                { prop: 'label', type: 'text', value: 'Characters' },
                { prop: 'variant', type: 'select', options: STYLES, value: 'solid' },
                { prop: 'color', type: 'select', options: COLORS, value: 'neutral' },
              ]}
              render={(v) => <Chip label={String(v.label) || 'Label'} variant={v.variant as ChipStyle} color={v.color as ChipColor} />}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Two styles by five colors. The neutral chip stays quiet in both: solid neutral sits on the elevated surface with primary text, outline neutral draws the hairline border with secondary text. A colored chip carries its color as the fill or the stroke.</Prose>
              {STYLES.map((variant) => (
                <Canvas key={variant} label={`variant="${variant}"`}>
                  {COLORS.map((color) => <Chip key={color} label={color[0].toUpperCase() + color.slice(1)} variant={variant} color={color} />)}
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
              { name: 'label', type: 'string', description: 'The word. One or two, sentence case.', required: true },
              { name: 'variant', type: "'solid' | 'outline'", default: "'solid'", description: 'Fill or hairline.' },
              { name: 'color', type: "'neutral' | 'primary' | 'success' | 'warning' | 'error'", default: "'neutral'", description: 'Neutral for a category; a semantic color for a state.' },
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
                { do: 'Label a category in outline neutral: Characters, Places, Events.', dont: "Don't color a category. Color is for a state." },
                { do: 'Use a color for a state the reader must notice: Starter in error, Alive in success.', dont: "Don't use primary red for decoration; it reads as danger." },
                { do: 'Keep the label to a word or two.', dont: "Don't put a sentence in a chip." },
                { do: 'Use Data Badge for a rarity or a rank.', dont: "Don't make a chip clickable. If it does something, it is a Button or a Tab." },
              ]} />
              <Prose>Structure follows the Figma set as reconciled on September 20, 2026: a full pill, the label role at Medium (NDG Sans 13/18, 500). The Figma variants are Style and Color; the props are variant and color.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
                'Renders a span. It is text, so it is read in flow and never receives focus.',
                'A solid colored chip sets dark text on the color and every color clears 4.5 to 1 on it. Outline warning on paper is the tightest pair; keep it to a word.',
                'Never let the color be the only signal. The label says the state; the color repeats it.',
            ]} />
          ),
        },
      ]}
    />
  );
}
