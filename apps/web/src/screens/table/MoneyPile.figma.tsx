/**
 * Code Connect mapping: BONES "Bill" (node 318:918) <-> MoneyPile. A bill on the
 * felt is drawn by MoneyPile's own Bill, which is internal to the pile: a screen
 * never places one bill alone, it hands the pile its denominations. So the Figma
 * bill maps to a pile of one, `Denomination` being that bill. The shop's
 * icon-size bill is BillIcon, a separate piece. Excluded from the app's tsc build
 * (see tsconfig.json); parsed by the Code Connect CLI via figma.config.json.
 */
import figma from '@figma/code-connect';
import { MoneyPile } from './MoneyPile';

figma.connect(MoneyPile, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=318-918', {
  props: {
    bills: figma.enum('Denomination', {
      '1': [1],
      '2': [2],
      '5': [5],
      '10': [10],
    }),
  },
  example: ({ bills }) => <MoneyPile bills={bills} settled={1} animate={false} />,
});
