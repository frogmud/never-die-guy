/**
 * A block of code in the mono face with a copy control. No highlighter: the
 * snippets are short and the type colour carries them.
 */

import { useState } from 'react';
import { Box } from '@mui/material';
import CopyIcon from '@mui/icons-material/ContentCopySharp';
import DoneIcon from '@mui/icons-material/DoneSharp';
import { tokens } from '@neverdieguy/tokens';
import { IconButton } from '@neverdieguy/ui';

export function CodeBlock({ code, flush }: { code: string; flush?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be refused; the code is still selectable.
    }
  };
  return (
    <Box sx={{ position: 'relative', bgcolor: '#111', border: flush ? 0 : `1px solid ${tokens.colors.border}`, borderTop: flush ? `1px solid ${tokens.colors.border}` : undefined, borderRadius: flush ? 0 : `${tokens.radius.md}px`, mb: flush ? 0 : 2 }}>
      <Box component="pre" sx={{ m: 0, p: 2, pr: 7, overflowX: 'auto', fontFamily: tokens.fonts.mono, fontSize: '0.8125rem', lineHeight: 1.6, color: tokens.colors.text.primary }}>
        <code>{code}</code>
      </Box>
      <Box sx={{ position: 'absolute', top: 6, right: 6 }}>
        <IconButton size="small" aria-label={copied ? 'Copied' : 'Copy code'} onClick={copy}>
          {copied ? <DoneIcon fontSize="small" sx={{ color: tokens.colors.success }} /> : <CopyIcon fontSize="small" />}
        </IconButton>
      </Box>
    </Box>
  );
}
