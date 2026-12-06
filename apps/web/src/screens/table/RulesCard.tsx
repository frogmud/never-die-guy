/**
 * The Rules tab (the creator, November 19, 2026): what a
 * player needs during a hand, always in view, and the rest in rows to open.
 * The block at the top is one throw drawn as the machine draws it with its
 * numbers under the shapes, then a line for each button under the button's
 * own label, with the bill's rungs beside the press. Under it the guide's
 * topics, closed until asked for, so a rule is found by its name and not by
 * reading a card top to bottom.
 *
 * The words are the engine's (`TABLE_GUIDE`), held to the reducer by
 * `guide.test.ts`. The card scrolls inside the panel: the list it
 * replaced ran past the panel's foot with no way to reach its last lines.
 *
 * A row is a button with `aria-expanded`, its
 * mark at the left so the whole row is the target and nothing to press sits
 * at the panel's right edge. Rows open and close at once, and the ring is
 * inset, since the panel clips its edges.
 *
 * NEVER DIE GUY
 */

import { useId } from 'react';
import { Box, Typography } from '@mui/material';
import { dieRoles, type Dice, type GuideAction, type GuideTopic, type RulesGuide } from '@ndg/ai-engine/ceelo-table';
import { tokens } from '../../theme';
import { BillIcon } from './BillIcon';
import { DIE_LOOK, dieStroke } from './DiceRow';
import { DieShape } from './DieShape';
import { COST_COLOR, SCORE_COLOR } from './palette';
import { type } from './type';

const rule = `1px solid ${tokens.colors.border}`;

/** The colour each button wears on the machine, as a mark beside its word: the words stay white at this size. */
const ACTION_MARK: Record<string, string> = { Bank: SCORE_COLOR, Press: COST_COLOR };

/** The example throw: each die's shape, coloured as the machine colours it, over its number, and what the throw scores. */
function Example({ dice, text }: { dice: readonly [number, number, number]; text: string }) {
  const throwOf = [...dice] as Dice;
  const roles = dieRoles(throwOf);
  const score = throwOf[roles.indexOf('point')] ?? throwOf[2];
  return (
    <Box role="img" aria-label={text} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, py: 1.5, px: 2, borderRadius: 2, border: rule, bgcolor: tokens.colors.background.default }}>
      <Box sx={{ display: 'flex', gap: 1.5 }}>
        {throwOf.map((value, index) => (
          <Box key={index} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
            <DieShape value={value} size={28} stroke={dieStroke(28)} {...DIE_LOOK[roles[index]]} />
            <Typography component="span" sx={type.mono} style={{ color: roles[index] === 'point' ? SCORE_COLOR : tokens.colors.text.secondary }}>{value}</Typography>
          </Box>
        ))}
      </Box>
      <Typography component="span" sx={{ ...type.mono, color: tokens.colors.text.secondary }}>scores</Typography>
      <Typography component="span" sx={{ ...type.display1, color: SCORE_COLOR }}>{score}</Typography>
    </Box>
  );
}

/** The bill's rungs as the bills themselves, each with its number. */
function Ladder({ rungs }: { rungs: readonly number[] }) {
  return (
    <Box role="img" aria-label={`The bill: ${rungs.join(', then ')}.`} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 0.75, rowGap: 0.5, mt: 1 }}>
      {rungs.map((rung, index) => (
        <Box key={rung} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
          {index > 0 && <Typography component="span" sx={{ ...type.mono, color: tokens.colors.text.disabled }}>{'→'}</Typography>}
          <BillIcon denomination={rung} size={22} />
          <Typography component="span" sx={{ ...type.mono, color: tokens.colors.text.primary }}>{rung}</Typography>
        </Box>
      ))}
    </Box>
  );
}

function Action({ action, keys }: { action: GuideAction; keys: boolean }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.25 }}>
      <Box aria-hidden sx={{ flexShrink: 0, width: 8, height: 8, mt: '6px', borderRadius: '1px' }} style={{ backgroundColor: ACTION_MARK[action.label] ?? tokens.colors.text.secondary }} />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography component="p" sx={{ ...type.body2, m: 0, color: tokens.colors.text.secondary }}>
          <Box component="strong" sx={{ fontWeight: 600, color: tokens.colors.text.primary }}>{action.label}</Box>
          {keys && action.key && (
            <Box component="kbd" aria-label={`key ${action.key}`} sx={{ ...type.mono, fontSize: '0.6875rem', lineHeight: 1, display: 'inline-block', mx: 0.75, px: 0.6, py: '2px', borderRadius: '3px', border: rule, color: tokens.colors.text.secondary, verticalAlign: '1px' }}>{action.key}</Box>
          )}
          {' '}{action.text}
        </Typography>
        {action.ladder && <Ladder rungs={action.ladder} />}
        {action.note && <Typography component="p" sx={{ ...type.caption, m: 0, mt: 1, color: tokens.colors.text.secondary }}>{action.note}</Typography>}
      </Box>
    </Box>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <Box component="svg" aria-hidden viewBox="0 0 12 12" sx={{ flexShrink: 0, width: 12, height: 12 }} style={{ transform: open ? 'rotate(90deg)' : 'none' }}>
      <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </Box>
  );
}

function Topic({ topic, open, onToggle, tall, baseId }: { topic: GuideTopic; open: boolean; onToggle: () => void; tall: boolean; baseId: string }) {
  const panelId = `${baseId}-${topic.id}`;
  return (
    <Box sx={{ borderTop: rule }}>
      <Box component="h3" sx={{ m: 0 }}>
        <Box
          component="button"
          type="button"
          data-rule-row={topic.id}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          sx={{
            ...type.body2,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            width: '100%',
            minHeight: tall ? 52 : 44,
            px: 2,
            py: 0,
            textAlign: 'left',
            color: tokens.colors.text.primary,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            '&:hover': { bgcolor: tokens.colors.background.elevated },
            // Inset: the panel runs to the window's edge and clips an outside ring.
            '&:focus-visible': { outline: `2px solid ${tokens.colors.text.primary}`, outlineOffset: -2 },
          }}
        >
          <Chevron open={open} />
          {topic.title}
        </Box>
      </Box>
      {open && (
        <Box id={panelId} component="dl" sx={{ m: 0, pl: 5.25, pr: 2, pb: 2, pt: 0.25, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {topic.entries.map((entry) => {
            // A sentence its term opens ("Trade swaps a held score") runs on from it; any other sits under its name.
            const runIn = /^[a-z]/.test(entry.text);
            return (
              <Box key={entry.term} sx={runIn ? { display: 'block' } : { display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                <Box component="dt" sx={{ ...type.body2, fontWeight: 600, color: tokens.colors.text.primary, display: runIn ? 'inline' : 'block' }}>{entry.term}</Box>
                <Box component="dd" sx={{ ...type.body2, m: 0, color: tokens.colors.text.secondary, display: runIn ? 'inline' : 'block' }}>{runIn ? ` ${entry.text}` : entry.text}</Box>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

interface RulesCardProps {
  guide: RulesGuide;
  /** The topics that are open, by id. The panel keeps them, so a row stays open across its tabs. */
  open: readonly string[];
  onOpen: (open: readonly string[]) => void;
  /** A phone: taller rows, and no keys beside the labels. */
  isMobile?: boolean;
  /** A last quiet line under the rows. */
  foot?: string;
}

export function RulesCard({ guide, open, onOpen, isMobile = false, foot }: RulesCardProps) {
  const baseId = useId();
  const toggle = (id: string) => onOpen(open.includes(id) ? open.filter((o) => o !== id) : [...open, id]);
  return (
    <Box data-rules sx={{ height: '100%', overflowY: 'auto', overscrollBehavior: 'contain', scrollbarWidth: 'thin' }}>
      <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Typography component="h2" sx={{ ...type.heading6, m: 0, color: tokens.colors.text.primary }}>How to play</Typography>
        <Example dice={guide.example.dice} text={guide.example.text} />
        <Typography component="p" sx={{ ...type.body2, m: 0, color: tokens.colors.text.primary }}>{guide.lead} {guide.example.text}</Typography>
        {guide.actions.map((action) => <Action key={action.label} action={action} keys={!isMobile} />)}
      </Box>
      <Box sx={{ borderBottom: rule }}>
        {guide.topics.map((topic) => <Topic key={topic.id} topic={topic} open={open.includes(topic.id)} onToggle={() => toggle(topic.id)} tall={isMobile} baseId={baseId} />)}
      </Box>
      {foot && <Typography component="p" sx={{ ...type.caption, m: 0, p: 2, color: tokens.colors.text.secondary }}>{foot}</Typography>}
    </Box>
  );
}
