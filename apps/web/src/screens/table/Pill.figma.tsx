/**
 * Code Connect mappings: BONES "Beat Chip" (node 318:1407) <-> Pill, which draws the
 * cabinet's beat strip (and the purse on the shop's counter). One mapping per
 * `Beat`, because each beat's colour is a theme value: Roll secondary, Decide
 * warning, Settle success, Match the primary text colour, as in TableMachine's
 * BEAT_COLORS. `State` is the code's `active`; the `Label` text layer is the
 * children. Each snippet carries the theme's import for its colour.
 *
 * On the table the whole strip takes the current beat's colour, and the settle
 * beat turns red for a bust and gold for a 4-5-6; the chips here are the resting
 * colours.
 *
 * Excluded from the app's tsc build (see tsconfig.json); parsed by the Code
 * Connect CLI via figma.config.json.
 */
import figma from '@figma/code-connect';
import { tokens } from '../../theme';
import { Pill } from './Pill';

const URL = 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=318-1407';
const props = {
  active: figma.enum('State', {
    Active: true,
    Inactive: false,
  }),
  label: figma.textContent('Label'),
};

figma.connect(Pill, URL, {
  variant: { Beat: 'Roll' },
  props,
  imports: ["import { Pill } from './Pill';", "import { tokens } from '../../theme';"],
  example: ({ active, label }) => <Pill color={tokens.colors.secondary} active={active}>{label}</Pill>,
});

figma.connect(Pill, URL, {
  variant: { Beat: 'Decide' },
  props,
  imports: ["import { Pill } from './Pill';", "import { tokens } from '../../theme';"],
  example: ({ active, label }) => <Pill color={tokens.colors.warning} active={active}>{label}</Pill>,
});

figma.connect(Pill, URL, {
  variant: { Beat: 'Settle' },
  props,
  imports: ["import { Pill } from './Pill';", "import { tokens } from '../../theme';"],
  example: ({ active, label }) => <Pill color={tokens.colors.success} active={active}>{label}</Pill>,
});

figma.connect(Pill, URL, {
  variant: { Beat: 'Match' },
  props,
  imports: ["import { Pill } from './Pill';", "import { tokens } from '../../theme';"],
  example: ({ active, label }) => <Pill color={tokens.colors.text.primary} active={active}>{label}</Pill>,
});
