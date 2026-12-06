import { ReactNode } from 'react';
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Box,
  CircularProgress,
  SxProps,
  Theme,
} from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { EmptyState } from './EmptyState';

export interface DataTableColumn {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
}

export interface DataTableProps {
  columns: DataTableColumn[];
  rows: Record<string, ReactNode>[];
  loading?: boolean;
  emptyMessage?: string;
  /** One button or link under the empty message: the way out. */
  emptyAction?: ReactNode;
  /** A few places to go instead, under the action: small link chips. */
  emptySuggestions?: ReactNode;
  sx?: SxProps<Theme>;
}

/**
 * DataTable - data table with loading + empty states (the empty one is EmptyState on its side, since a table reads across); sort the rows before passing them. Maps to the BONES
 * "DataTable" component (State=Default|Empty|Loading).
 */
export function DataTable({
  columns,
  rows,
  loading,
  emptyMessage = 'No items match your filters.',
  emptyAction,
  emptySuggestions,
  sx,
}: DataTableProps) {
  return (
    <Box
      sx={{
        border: `1px solid ${tokens.colors.border}`,
        borderRadius: `${tokens.radius.xl}px`,
        overflow: 'hidden',
        backgroundColor: tokens.colors.background.paper,
        ...sx,
      }}
    >
      <Table size="small">
        <TableHead>
          <TableRow>
            {columns.map((c) => (
              <TableCell
                key={c.key}
                align={c.align}
                sx={{
                  color: tokens.colors.text.secondary,
                  fontWeight: 600,
                  borderColor: tokens.colors.border,
                }}
              >
                {c.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={i}>
              {columns.map((c) => (
                <TableCell
                  key={c.key}
                  align={c.align}
                  sx={{ color: tokens.colors.text.primary, borderColor: tokens.colors.border }}
                >
                  {row[c.key]}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress size={24} sx={{ color: tokens.colors.primary }} />
        </Box>
      )}
      {!loading && rows.length === 0 && (
        <EmptyState direction="row" jaw="gape" message={emptyMessage} action={emptyAction} suggestions={emptySuggestions} />
      )}
    </Box>
  );
}
