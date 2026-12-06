/**
 * The props of a component, on the system's own Data Table.
 */

import { Box } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { DataTable } from '@neverdieguy/ui';

export interface PropRow {
  name: string;
  type: string;
  default?: string;
  description: string;
  required?: boolean;
}

const code = { fontFamily: tokens.fonts.mono, fontSize: '0.8125rem', whiteSpace: 'nowrap' } as const;

export function PropsTable({ rows }: { rows: PropRow[] }) {
  return (
    <Box sx={{ overflowX: 'auto', mb: 2 }}>
      <DataTable
        columns={[
          { key: 'name', label: 'Prop' },
          { key: 'type', label: 'Type' },
          { key: 'default', label: 'Default' },
          { key: 'description', label: 'Description' },
        ]}
        rows={rows.map((r) => ({
          name: (
            <Box component="span" sx={{ ...code, color: tokens.colors.text.primary }}>
              {r.name}
              {r.required && <Box component="span" aria-label="required" sx={{ color: tokens.colors.primary, ml: 0.25 }}>*</Box>}
            </Box>
          ),
          type: <Box component="span" sx={{ ...code, color: tokens.colors.secondary, whiteSpace: 'normal' }}>{r.type}</Box>,
          default: <Box component="span" sx={{ ...code, color: tokens.colors.text.secondary }}>{r.default ?? 'none'}</Box>,
          description: r.description,
        }))}
      />
    </Box>
  );
}
