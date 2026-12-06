import StarIcon from '@mui/icons-material/StarSharp';
import BoltIcon from '@mui/icons-material/BoltSharp';
import { tokens } from '@neverdieguy/tokens';
import { CircleIcon } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const SIZES = ['sm', 'md', 'lg', 'xl', 'xxl'] as const;
const COLORS = { neutral: undefined, primary: tokens.colors.primary, success: tokens.colors.success, info: tokens.colors.info } as const;

export function CircleIconDoc() {
  const entry = entryFor('circle-icon', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Circle Icon"
      lead="A glyph on a disc. Given a color, the disc is a 12 percent tint of it, so the icon keeps its full color on top; given none, it is the neutral disc, solid on the elevated surface. For a feature row, an empty state, a stat's mark."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="CircleIcon"
              controls={[
                { prop: 'size', type: 'select', options: SIZES, value: 'md' },
                { prop: 'color', type: 'select', options: Object.keys(COLORS), value: 'neutral' },
              ]}
              render={(v) => <CircleIcon icon={<StarIcon />} size={v.size as (typeof SIZES)[number]} color={COLORS[v.color as keyof typeof COLORS]} />}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Four sizes in the Figma set, sm to xl, and a fifth, xxl, in code; neutral or primary there, any color here.</Prose>
              <Canvas label="size">
                {SIZES.map((size) => <CircleIcon key={size} icon={<StarIcon />} size={size} />)}
              </Canvas>
              <Canvas label="color">
                <CircleIcon icon={<BoltIcon />} />
                <CircleIcon icon={<BoltIcon />} color={tokens.colors.primary} />
                <CircleIcon icon={<BoltIcon />} color={tokens.colors.success} />
                <CircleIcon icon={<BoltIcon />} color={tokens.colors.info} />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'icon', type: 'ReactNode', description: 'The glyph, an MUI icon element.', required: true },
              { name: 'color', type: 'string', description: 'A hex color. The disc takes it at 12 percent, the icon at full.' },
              { name: 'size', type: "'sm' | 'md' | 'lg' | 'xl' | 'xxl' | number", default: "'md'", description: 'A preset, 32 to 80px, or a pixel size.' },
              { name: 'iconSize', type: 'number', description: 'The glyph size, when the preset\'s is wrong.' },
              { name: 'centered', type: 'boolean', default: 'false', description: 'Center it in its column.' },
              { name: 'mb', type: 'number', description: 'Margin under it, in spacing units.' },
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
                { do: 'Use it to mark a thing: a feature in a list, the mascot slot in an empty state.', dont: "Don't make it a button. If it is pressed, it is an Icon Button." },
                { do: 'Keep one color per group of them.', dont: "Don't tint every icon differently for decoration." },
                { do: 'Use lg and up on their own line, sm and md inline.', dont: "Don't put an xl disc inside a table row." },
              ]} />
              <Prose>The company site's service list and the home page's three feature rows use it.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Decorative: the disc has no role and MUI icons are aria-hidden by default, so nothing is announced. Put the meaning in the words beside it.',
              'The icon is drawn at full color on a 12 percent tint, so it clears 3 to 1 as a graphic.',
              'A pixel size below 32 makes the glyph small; keep sm as the floor.',
            ]} />
          ),
        },
      ]}
    />
  );
}
