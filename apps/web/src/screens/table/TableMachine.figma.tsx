/**
 * Code Connect mappings: BONES "Table Button" (node 318:927) <-> ActionButton, the
 * large button both machines use. One mapping per `Color`, because the colour is
 * a value from BUTTON_COLORS or the theme rather than a string: Go, Bank and Press
 * are BUTTON_COLORS.go, .bank and .press (Bank sets dark text), Neutral is the
 * elevated background that Back, Leave game and the other quiet choices wear.
 * The `Label` text layer is the label. Each snippet carries the imports its colour
 * needs (the CLI takes `imports` only as literal strings).
 *
 * Excluded from the app's tsc build (see tsconfig.json); parsed by the Code
 * Connect CLI via figma.config.json.
 */
import figma from '@figma/code-connect';
import { tokens } from '../../theme';
import { ActionButton, BUTTON_COLORS } from './TableMachine';

const URL = 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=318-927';
const props = { label: figma.textContent('Label') };

figma.connect(ActionButton, URL, {
  variant: { Color: 'Go' },
  props,
  imports: ["import { ActionButton, BUTTON_COLORS } from './TableMachine';"],
  example: ({ label }) => <ActionButton label={label} color={BUTTON_COLORS.go} onClick={() => {}} />,
});

figma.connect(ActionButton, URL, {
  variant: { Color: 'Bank' },
  props,
  imports: ["import { ActionButton, BUTTON_COLORS } from './TableMachine';", "import { tokens } from '../../theme';"],
  example: ({ label }) => (
    <ActionButton label={label} color={BUTTON_COLORS.bank} textColor={tokens.colors.background.default} onClick={() => {}} />
  ),
});

figma.connect(ActionButton, URL, {
  variant: { Color: 'Press' },
  props,
  imports: ["import { ActionButton, BUTTON_COLORS } from './TableMachine';"],
  example: ({ label }) => <ActionButton label={label} color={BUTTON_COLORS.press} onClick={() => {}} />,
});

figma.connect(ActionButton, URL, {
  variant: { Color: 'Neutral' },
  props,
  imports: ["import { ActionButton } from './TableMachine';", "import { tokens } from '../../theme';"],
  example: ({ label }) => <ActionButton label={label} color={tokens.colors.background.elevated} onClick={() => {}} />,
});
