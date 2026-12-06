import { Box } from '@mui/material';
import { LinearProgress, type LinearProgressColor } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const COLORS: LinearProgressColor[] = ['primary', 'secondary', 'success', 'warning', 'error'];
const VALUES = ['25', '50', '75', '100'] as const;

export function LinearProgressDoc() {
  const entry = entryFor('linear-progress', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Linear Progress"
      lead="A bar from 0 to 100, six pixels tall with round ends, in one of five colors. Omit the value when you can’t measure progress."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="LinearProgress"
              controls={[
                { prop: 'value', type: 'select', options: VALUES, value: '50' },
                { prop: 'color', type: 'select', options: COLORS, value: 'primary' },
              ]}
              render={(v) => <Box sx={{ width: '100%' }}><LinearProgress value={Number(v.value)} color={v.color as LinearProgressColor} /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Five colors at the same value, followed by a bar with no set value. The track is the border color, so the bar reads on paper and on the default background alike.</Prose>
              <Canvas label="color" column>
                {COLORS.map((color) => <LinearProgress key={color} value={64} color={color} />)}
              </Canvas>
              <Canvas label="no value, indeterminate" column>
                <LinearProgress />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'value', type: 'number', description: '0 to 100. Omit it for an indeterminate bar.' },
              { name: 'color', type: "'primary' | 'secondary' | 'success' | 'warning' | 'error'", default: "'primary'", description: 'Primary is the brand red, secondary the cyan. Success, warning and error mean what they say.' },
              { name: 'sx', type: 'SxProps', description: 'Layout only, usually a width.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Show a value when you know it: health, a countdown, a page count.', dont: "Don't fake a value for a load you cannot measure; use indeterminate." },
                { do: 'Put the number beside the bar when it matters.', dont: "Don't rely on the bar alone for a value a reader needs to compare." },
                { do: 'Change color with meaning: success at the end, error when time is out.', dont: "Don't animate the color on every tick." },
              ]} />
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders with the progressbar role and, with a value, aria-valuenow from 0 to 100.',
              'The bar has no label prop; put the words beside it in the same row, as the countdown does with its seconds.',
              'With reduced motion on, an indeterminate bar is a dim, still track instead of the sweep.',
            ]} />
          ),
        },
      ]}
    />
  );
}
