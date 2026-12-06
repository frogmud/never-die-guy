/**
 * Code Connect mapping: BONES "Setting Row" (node 71:25) <-> @neverdieguy/ui SettingRow.
 *
 * The Figma component has a `Control` variant (Switch | Chevron | Value), and since
 * September 30, 2026 the code SettingRow has the matching `control` prop, so each variant
 * gets its own example. The title, description and read-out come from the `Title`,
 * `Description` and `Value` text layers.
 *
 * Excluded from the package tsc build (see tsconfig.json); parsed by the Code Connect CLI
 * via figma.config.json.
 */
import figma from '@figma/code-connect';
import { SettingRow } from './SettingRow';

const URL = 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=71-25';

figma.connect(SettingRow, URL, {
  variant: { Control: 'Switch' },
  props: {
    title: figma.textContent('Title'),
    description: figma.textContent('Description'),
  },
  example: ({ title, description }) => (
    <SettingRow title={title} description={description} checked={false} onChange={() => {}} />
  ),
});

figma.connect(SettingRow, URL, {
  variant: { Control: 'Chevron' },
  props: {
    title: figma.textContent('Title'),
    description: figma.textContent('Description'),
  },
  example: ({ title, description }) => (
    <SettingRow title={title} description={description} control="chevron" onClick={() => {}} />
  ),
});

figma.connect(SettingRow, URL, {
  variant: { Control: 'Value' },
  props: {
    title: figma.textContent('Title'),
    description: figma.textContent('Description'),
    value: figma.textContent('Value'),
  },
  example: ({ title, description, value }) => (
    <SettingRow title={title} description={description} control="value" value={value} onClick={() => {}} />
  ),
});
