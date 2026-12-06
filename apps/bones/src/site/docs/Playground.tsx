/**
 * A live example with controls. The controls are the component's own enum
 * and boolean props; the snippet under the canvas rewrites as they change and
 * omits anything left at its default, so it reads as the code you would write.
 */

import { useMemo, useState, type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { Select, Switch, TextField } from '@neverdieguy/ui';
import { CodeBlock } from './CodeBlock';

export type ControlValue = string | boolean;

export interface Control {
  prop: string;
  label?: string;
  type: 'select' | 'boolean' | 'text';
  options?: readonly string[];
  /**
   * The starting value. For a select or a boolean it is the component's
   * default, so the snippet leaves the prop out while it stays there.
   */
  value: ControlValue;
  /** The value is the element's children in the snippet, not an attribute. */
  children?: boolean;
}

export type Values = Record<string, ControlValue>;

export function snippet(component: string, controls: Control[], values: Values): string {
  const attrs: string[] = [];
  let inner: string | null = null;
  for (const c of controls) {
    const v = values[c.prop];
    if (c.children) {
      inner = String(v);
      continue;
    }
    if (c.type === 'text') {
      if (v !== '') attrs.push(`${c.prop}="${v}"`);
      continue;
    }
    if (v === c.value) continue;
    if (c.type === 'boolean') {
      if (v) attrs.push(c.prop);
      continue;
    }
    attrs.push(`${c.prop}="${v}"`);
  }
  const open = [component, ...attrs].join(' ');
  return inner === null ? `<${open} />` : `<${open}>${inner}</${component}>`;
}

interface PlaygroundProps {
  component: string;
  controls: Control[];
  render: (values: Values) => ReactNode;
}

export function Playground({ component, controls, render }: PlaygroundProps) {
  const [values, setValues] = useState<Values>(() => Object.fromEntries(controls.map((c) => [c.prop, c.value])));
  const set = (prop: string, v: ControlValue) => setValues((s) => ({ ...s, [prop]: v }));
  const code = useMemo(() => snippet(component, controls, values), [component, controls, values]);

  return (
    <Box sx={{ border: `1px solid ${tokens.colors.border}`, borderRadius: `${tokens.radius.lg}px`, overflow: 'hidden', mb: 3 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 240px' } }}>
        <Box
          sx={{
            minHeight: 240,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 4,
            bgcolor: tokens.colors.background.paper,
            backgroundImage: `radial-gradient(${tokens.colors.border} 1px, transparent 1px)`,
            backgroundSize: '16px 16px',
          }}
        >
          {render(values)}
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: 2, bgcolor: tokens.colors.background.default, borderLeft: { md: `1px solid ${tokens.colors.border}` }, borderTop: { xs: `1px solid ${tokens.colors.border}`, md: 0 } }}>
          {controls.map((c) => {
            const label = c.label ?? c.prop;
            const v = values[c.prop];
            if (c.type === 'boolean') {
              return <Switch key={c.prop} checked={Boolean(v)} onChange={(next) => set(c.prop, next)} label={label} size="small" />;
            }
            if (c.type === 'text') {
              return <TextField key={c.prop} label={label} value={String(v)} onChange={(next) => set(c.prop, next)} />;
            }
            return (
              <Box key={c.prop}>
                <Typography variant="caption" sx={{ display: 'block', mb: 0.5, color: tokens.colors.text.secondary }}>{label}</Typography>
                <Select value={String(v)} onChange={(next) => set(c.prop, next)} options={(c.options ?? []).map((o) => ({ value: o, label: o }))} />
              </Box>
            );
          })}
        </Box>
      </Box>
      <CodeBlock code={code} flush />
    </Box>
  );
}
