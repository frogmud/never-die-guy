/**
 * Code Connect mapping: BONES "D6" (node 326:1463) <-> DiceShape with six sides.
 * `Value` is the face. BONES's D6 is still the green diamond with a numeral, so
 * the mapping stays on DiceShape, which draws it. The table itself has drawn
 * its dice as the shapes first drawn for the battle since September 30, 2026
 * (`screens/table/DieShape.tsx`, coloured by role in DiceRow); when BONES
 * redraws the D6 set to match, this mapping moves to DieShape and DiceShape
 * goes. Excluded from the app's tsc build (see tsconfig.json); parsed by the
 * Code Connect CLI via figma.config.json.
 */
import figma from '@figma/code-connect';
import { tokens } from '../theme';
import { DiceShape } from './DiceShapes';

figma.connect(DiceShape, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=326-1463', {
  props: {
    value: figma.enum('Value', {
      '1': 1,
      '2': 2,
      '3': 3,
      '4': 4,
      '5': 5,
      '6': 6,
    }),
  },
  imports: ["import { DiceShape } from './DiceShapes';", "import { tokens } from '../theme';"],
  example: ({ value }) => <DiceShape sides={6} value={value} color={tokens.colors.game.dice.d6} />,
});
