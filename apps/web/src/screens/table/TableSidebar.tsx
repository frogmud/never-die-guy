/**
 * The right-hand panel, kept from the run: Game / Rules / Options tabs. Game
 * shows the score as the battle's panel did (both seats, the first seat's
 * first), the last roll, the feed newest-first, the on-the-table and to-beat
 * pills, and the counters. No timers live here.
 *
 * Type follows ./type.ts: the UI face for words, mono for numbers, pixel at
 * Display 2 for the seat totals, sentence case throughout.
 *
 * NEVER DIE GUY
 */

import { useEffect, useId, useRef, useState } from 'react';
import { Box, Button, Tabs, Tab, Typography, keyframes } from '@mui/material';
import PauseIcon from '@mui/icons-material/PauseSharp';
import { TABLE_GUIDE, dieRoles, outcomeLabel, type Dice, type TableState } from '@ndg/ai-engine/ceelo-table';
import { tokens } from '../../theme';
import { useGameSettings } from '../../contexts/GameSettingsContext';
import { motion } from '@neverdieguy/tokens';
import { SettingsTab } from './SettingsTab';
import { DIE_LOOK, dieStroke } from './DiceRow';
import { DieShape } from './DieShape';
import { RedMark } from './RedMark';
import { RulesCard } from './RulesCard';
import { roundsLeft } from './table-view';
import skullDome from '../../assets/ndg-skull-dome.svg';
import { type } from './type';
import { SCORE_COLOR } from './palette';

// The panel fades up once as the sidebar mounts, and not at all with the
// game's Animations switch off: every piece of the game's motion obeys it.
const tabContentFade = keyframes`
  0% { opacity: 0; transform: translateY(8px); }
  100% { opacity: 1; transform: translateY(0); }
`;

export type FeedTone = 'neutral' | 'good' | 'bad' | 'gold';

export interface TableFeedEntry {
  id: string;
  text: string;
  detail?: string;
  tone: FeedTone;
}

const FEED_COLOR: Record<FeedTone, string> = {
  neutral: tokens.colors.text.primary,
  // White, as the battle's feed had it: green is the bills' and the button that moves on.
  good: tokens.colors.text.primary,
  // White words after the red mark: the brand red never sets words this small.
  bad: tokens.colors.text.primary,
  gold: tokens.colors.warning,
};

const rowBorder = `1px solid ${tokens.colors.border}`;

function LobbyTab({ highScore }: { highScore: number }) {
  return (
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, mb: 1 }}>
        <Box component="img" src={skullDome} alt="" sx={{ width: 40, height: 44 }} />
        <Typography sx={{ ...type.display2, color: tokens.colors.text.primary }}>Never Die Guy</Typography>
      </Box>
      <Typography sx={{ ...type.body2, color: tokens.colors.text.secondary, textAlign: 'center' }}>
        New game plays the house. Five rounds each. Nothing is saved.
      </Typography>
      {highScore > 0 && (
        <Box sx={{ p: 1.5, borderRadius: 2, border: rowBorder, textAlign: 'center' }}>
          <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary, mb: 0.5 }}>Session best</Typography>
          <Typography sx={{ ...type.display2, color: tokens.colors.warning }}>{highScore}</Typography>
        </Box>
      )}
    </Box>
  );
}

/**
 * A count in a panel. `marker` is for the brand red: a number under 24px in
 * red is under 4.5 to 1 on the panel, and the red never goes soft, so the
 * number is white and a short red bar under it carries the colour.
 */
export function Counter({ label, value, color, marker }: { label: string; value: string; color: string; marker?: string }) {
  return (
    <Box sx={{ flex: 1, p: 1.5, borderRadius: 2, border: rowBorder, textAlign: 'center' }}>
      <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary, mb: 0.5 }}>{label}</Typography>
      <Typography sx={{ ...type.monoLarge }} style={{ color }}>{value}</Typography>
      {marker && <Box aria-hidden sx={{ width: 16, height: 2, mx: 'auto', mt: 0.5, mb: -0.75, borderRadius: '1px' }} style={{ backgroundColor: marker }} />}
    </Box>
  );
}

/** The last roll's three shapes at text size, coloured as the machine colours them, before the notation that names them. */
function RollShapes({ dice }: { dice: Dice }) {
  const roles = dieRoles(dice);
  return (
    <Box component="span" aria-hidden sx={{ display: 'inline-flex', gap: '3px', mr: 1, verticalAlign: 'middle', position: 'relative', top: -1 }}>
      {dice.map((value, index) => <DieShape key={index} value={value} size={16} stroke={dieStroke(16)} {...DIE_LOOK[roles[index]]} />)}
    </Box>
  );
}

interface PlayingTabProps {
  state: TableState;
  feed: TableFeedEntry[];
  /** Absent inside the phone's pause menu, where the menu itself is the pause. */
  onPause?: () => void;
  /** Inside the phone menu: the seat total and the pills are on the felt behind it, so the feed takes their room. */
  embedded?: boolean;
}

function PlayingTab({ state, feed, onPause, embedded = false }: PlayingTabProps) {
  const rival = state.seats[state.active === 0 ? 1 : 0];
  const left = roundsLeft(state);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* The score, the first seat's first, as the mat's board has it. */}
      <Box sx={{ display: 'flex', gap: 1, p: 2, borderBottom: rowBorder, flexShrink: 0 }}>
        <Counter label={state.seats[0].name} value={String(state.seats[0].score)} color={tokens.colors.text.primary} />
        <Counter label={state.seats[1].name} value={String(state.seats[1].score)} color={tokens.colors.text.primary} />
      </Box>

      {/* The last roll, the run's mono notation line: white words with the
          dice's shapes before them, so the shape sits beside its number. */}
      <Box sx={{ px: 2, py: 1, borderBottom: rowBorder, textAlign: 'center', minHeight: 38, flexShrink: 0 }}>
        <Typography sx={type.mono} style={{ color: state.dice ? tokens.colors.text.primary : tokens.colors.text.disabled }}>
          {state.dice && <RollShapes dice={state.dice} />}
          {state.dice ? `${state.dice.join(' + ')} = ${outcomeLabel(state.dice)}` : 'No roll yet'}
        </Typography>
      </Box>

      {/* Feed, newest first. A named region and a Tab stop, so the keyboard
          can scroll it in every browser (Safari skips a scroller with nothing
          focusable in it). The ring is inset: the panel clips its edges. */}
      <Box role="region" aria-label="Game feed" tabIndex={0} sx={{ flex: 1, overflow: 'auto', borderBottom: rowBorder, minHeight: embedded ? 132 : 0, '&:focus-visible': { outlineOffset: -2 } }}>
        {feed.length === 0 ? (
          <Box sx={{ p: 2, textAlign: 'center' }}>
            <Typography sx={{ ...type.body2, color: tokens.colors.text.disabled }}>No rolls yet</Typography>
          </Box>
        ) : (
          feed.map((entry) => (
            <Box key={entry.id} sx={{ px: 2, py: 1.25, borderBottom: rowBorder, textAlign: 'center' }}>
              <Typography sx={type.mono} style={{ color: FEED_COLOR[entry.tone] }}>{entry.tone === 'bad' && <RedMark />}{entry.text}</Typography>
              {entry.detail && (
                <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary }}>{entry.detail}</Typography>
              )}
            </Box>
          ))
        )}
      </Box>

      {!embedded && (<>
      {/* On the table x to beat: yellow for what would score, the brand red for what it has to beat */}
      <Box sx={{ p: 1.5, borderBottom: rowBorder, flexShrink: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <Box sx={{ flex: 1, bgcolor: SCORE_COLOR, py: 0.75, px: 2, borderRadius: 50, textAlign: 'center' }}>
            <Typography sx={{ ...type.monoLarge, color: tokens.colors.background.default }}>
              {state.phase === 'decision' ? state.roundPoints : 0}
            </Typography>
          </Box>
          <Typography sx={{ ...type.display2, color: tokens.colors.primary }}>x</Typography>
          <Box sx={{ flex: 1, bgcolor: tokens.colors.primary, py: 0.75, px: 2, borderRadius: 50, textAlign: 'center' }}>
            <Typography sx={{ ...type.monoLarge, color: tokens.colors.text.primary }}>{rival.score}</Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', px: 1, mt: 0.5 }}>
          <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary }}>On the table</Typography>
          <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary }}>To beat</Typography>
        </Box>
      </Box>
      </>)}

      {/* Counters and pause */}
      <Box sx={{ display: 'flex', gap: 1, p: 2, flexShrink: 0 }}>
        <Counter label="Presses" value={String(state.pressCount)} color={tokens.colors.text.primary} />
        <Counter label={state.suddenDeath ? 'Sudden death' : 'Rounds left'} value={state.suddenDeath ? '1' : String(left)} color={tokens.colors.text.primary} marker={tokens.colors.primary} />
        {onPause && (
          <Button
            variant="contained"
            onClick={onPause}
            aria-label="Pause"
            sx={{
              minWidth: 56,
              bgcolor: tokens.colors.warning,
              color: tokens.colors.background.default,
              // Holds its colour under MUI's contained hover; nothing else changes.
              '&:hover': { bgcolor: tokens.colors.warning },
            }}
          >
            <PauseIcon />
          </Button>
        )}
      </Box>
    </Box>
  );
}

export type SidebarTab = 'game' | 'rules' | 'options';

/** A screen asking the panel for a tab: the start screen's How to play asks for Rules. `n` tells one ask from the next. */
export interface TabAsk {
  tab: SidebarTab;
  n: number;
}

/**
 * The panel's tab. The panel keeps its own: on a phone it mounts with the
 * menu, so the menu opens on Game each time. Until October 10, 2026 the
 * screens owned it so the start screen's Settings could open Options; that
 * button opens its own dialog now (SettingsDialog.tsx).
 *
 * A screen can still ask for a tab (`ask`; the creator, November 19, 2026:
 * How to play opens Rules). The panel answers each ask once, as it mounts or
 * as the ask arrives, and the tab is the panel's again after it.
 */
export function useSidebarTab(ask?: TabAsk | null) {
  const [tab, setTab] = useState<SidebarTab>(ask?.tab ?? 'game');
  const answered = useRef(ask?.n);
  useEffect(() => {
    if (!ask || ask.n === answered.current) return;
    answered.current = ask.n;
    setTab(ask.tab);
  }, [ask]);
  return [tab, setTab] as const;
}

/**
 * Where an ask lands the focus on a desktop: the tab it opened, so a keyboard
 * and a screen reader are at the rules they asked for. A phone's menu is a
 * dialog and keeps its own focus.
 */
export function useAskFocus(ask: TabAsk | null | undefined, tabsId: string, embedded: boolean) {
  const answered = useRef(ask?.n);
  useEffect(() => {
    if (!ask || ask.n === answered.current) return;
    answered.current = ask.n;
    if (!embedded) document.getElementById(`${tabsId}-${ask.tab}`)?.focus();
  }, [ask, tabsId, embedded]);
}

interface TableSidebarProps {
  state: TableState;
  feed: TableFeedEntry[];
  playing: boolean;
  width: number;
  isMobile?: boolean;
  /** Inside the phone's pause menu: full width, no rule, no pause button (the menu is the pause). */
  embedded?: boolean;
  /** Absent when there is nothing to pause: the button hides. */
  onPause?: () => void;
  /** A tab the screen asks for, answered once. */
  ask?: TabAsk | null;
}

export function TableSidebar({ state, feed, playing, width, isMobile = false, embedded = false, onPause, ask }: TableSidebarProps) {
  const tabHeight = isMobile ? 56 : 48;
  const { animationsEnabled } = useGameSettings();
  const [activeTab, setActiveTab] = useSidebarTab(ask);
  // The rules' open rows are the panel's, so they stay open across its tabs.
  const [openRules, setOpenRules] = useState<readonly string[]>([]);
  // One panel whose contents follow the tab; the ids pair it with its tab.
  const tabsId = useId();
  const tabProps = (value: SidebarTab) => ({ value, id: `${tabsId}-${value}`, 'aria-controls': `${tabsId}-panel` });
  useAskFocus(ask, tabsId, embedded);

  return (
    <Box
      sx={{
        width: embedded ? '100%' : width,
        flexShrink: 0,
        bgcolor: tokens.colors.background.paper,
        borderLeft: embedded ? 'none' : rowBorder,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100%',
        minHeight: 0,
        overflow: 'hidden',
      }}
    >
      <Box sx={{ borderBottom: rowBorder, height: tabHeight, flexShrink: 0 }}>
        <Tabs
          value={activeTab}
          onChange={(_, value) => setActiveTab(value)}
          variant="fullWidth"
          sx={{
            height: tabHeight,
            minHeight: tabHeight,
            '& .MuiTabs-indicator': { backgroundColor: tokens.colors.text.primary, height: 2 },
            '& .MuiTabs-flexContainer': { height: tabHeight },
            '& .MuiTab-root': {
              height: tabHeight,
              minHeight: tabHeight,
              fontWeight: 500,
              fontSize: isMobile ? '1rem' : '0.875rem',
              textTransform: 'none',
              color: tokens.colors.text.secondary,
              '&.Mui-selected': { color: tokens.colors.text.primary },
              '&:hover:not(.Mui-selected)': { color: tokens.colors.text.primary, bgcolor: tokens.colors.background.elevated },
            },
          }}
        >
          <Tab {...tabProps('game')} label="Game" />
          <Tab {...tabProps('rules')} label="Rules" />
          <Tab {...tabProps('options')} label="Options" />
        </Tabs>
      </Box>

      <Box role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-${activeTab}`} sx={{ flex: 1, overflow: 'hidden', minHeight: 0, animation: animationsEnabled ? `${tabContentFade} 200ms ${motion.easing.smooth}` : 'none' }}>
        {activeTab === 'game' && (playing ? <PlayingTab state={state} feed={feed} onPause={embedded ? undefined : onPause} embedded={embedded} /> : <LobbyTab highScore={state.highScore} />)}
        {activeTab === 'rules' && <RulesCard guide={TABLE_GUIDE} open={openRules} onOpen={setOpenRules} isMobile={isMobile} />}
        {activeTab === 'options' && <SettingsTab />}
      </Box>
    </Box>
  );
}
