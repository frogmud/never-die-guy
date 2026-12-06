/**
 * Code Connect mapping: BONES "Page Header" (node 71:1165) <-> @neverdieguy/ui PageHeader.
 *
 * Figma variants: Breadcrumb=Show|Hide x Action=None|Button. Mapped to the code props:
 *   - Breadcrumb=Show  -> a sample breadcrumb trail; Hide -> omitted.
 *   - Action=Button    -> the ui Button, Contained at the default size with the label
 *     "Button", which is the instance the Figma variant nests (node 49:7657); None -> omitted.
 * The action is a slot in code (the page supplies its own button); the example fills it
 * with the ui Button the way a page would.
 *
 * Excluded from the package tsc build (see tsconfig.json); parsed by the Code Connect CLI
 * via figma.config.json. See docs/ds/reconciliation.md.
 */
import figma from '@figma/code-connect';
import { PageHeader } from './PageHeader';
import { Button } from './Button';

figma.connect(
  PageHeader,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=71-1165',
  {
    props: {
      breadcrumbs: figma.enum('Breadcrumb', {
        Show: [
          { label: 'Wiki', onClick: () => {} },
          { label: 'Items', onClick: () => {} },
          { label: 'Cleaver' },
        ],
        Hide: undefined,
      }),
      action: figma.enum('Action', {
        Button: <Button>Button</Button>,
        None: undefined,
      }),
    },
    example: ({ breadcrumbs, action }) => (
      <PageHeader title="Cleaver" breadcrumbs={breadcrumbs} action={action} />
    ),
  },
);
