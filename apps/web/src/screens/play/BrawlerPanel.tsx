/**
 * The right-hand panel while the brawler has the stage: Controls and Options,
 * in the table's panel's place and at its width. On a phone it fills the menu
 * behind the bar's button.
 *
 * Controls is the layout chosen, read from the game's own table of layouts:
 * the keys by their letters, a controller's four buttons by where they sit,
 * since the letters printed on them differ from one maker to the next.
 * Options is the site's two switches (Sound effects and Animations rule the
 * game's sound and its motion through the seam) and the game's own three: the
 * speed, the buttons and the gore. What is set here is kept by the game's one
 * record, as a change in its own Settings is.
 *
 * Health and the chambers are not here: they stay on the game's own status
 * bar, on the screen.
 *
 * NEVER DIE GUY
 */

import { useId, useState, type MouseEvent } from 'react';
import { Box, Button, Tab, Tabs, Typography } from '@mui/material';
import PauseIcon from '@mui/icons-material/PauseSharp';
import SpeedIcon from '@mui/icons-material/SpeedSharp';
import GamepadIcon from '@mui/icons-material/GamepadSharp';
import GoreIcon from '@mui/icons-material/OpacitySharp';
import type { BrawlerLayout, BrawlerSettings } from 'virtual:ndg-brawler';
import { tokens } from '../../theme';
import { SettingRow, SettingRows } from '../table/SettingsTab';
import { optionSwitch } from '../table/late-pieces';
import { type } from '../table/type';

const rowBorder = `1px solid ${tokens.colors.border}`;

/** Where a controller's button sits, for the letter a controller prints there (the game's PLACE). */
const PLACE: Record<string, string> = { B: 'Bottom', A: 'Right', Y: 'Left', X: 'Top' };
const placeOf = (letters: string) => [...letters].map((letter) => PLACE[letter] ?? letter).join(' or ');

/** The four moves, in the order the game's own Settings names them. */
const MOVES = [['Hit', 'hit'], ['Jump', 'jump'], ['Special', 'special'], ['Dash', 'dash']] as const;

/** The rows of the Controls tab for a layout: what it does, the key, the controller's button. */
export function controlRows(layout: BrawlerLayout): [string, string, string][] {
  return [
    ['Move', 'Arrows or WASD', 'Pad or stick'],
    ...MOVES.map(([label, move]): [string, string, string] => [label, layout.keys[move], move === 'special' ? `${placeOf(layout.pad[move])} or a shoulder` : placeOf(layout.pad[move])]),
    ['Pause', 'Enter', 'Start'],
  ];
}

function ControlsTab({ layout }: { layout: BrawlerLayout }) {
  const cell = { ...type.body2, textAlign: 'left', py: 1, px: 1, borderBottom: rowBorder, fontWeight: 350 } as const;
  return (
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2, height: '100%', overflowY: 'auto' }}>
      <Typography sx={{ fontWeight: 600, fontSize: '1rem' }}>{layout.name}</Typography>
      <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse' }}>
        <Box component="thead">
          <Box component="tr">
            <Box component="th" scope="col" sx={{ ...cell, ...type.caption, color: tokens.colors.text.secondary }}>Move</Box>
            <Box component="th" scope="col" sx={{ ...cell, ...type.caption, color: tokens.colors.text.secondary }}>Keys</Box>
            <Box component="th" scope="col" sx={{ ...cell, ...type.caption, color: tokens.colors.text.secondary }}>Controller</Box>
          </Box>
        </Box>
        <Box component="tbody">
          {controlRows(layout).map(([label, keys, pad]) => (
            <Box component="tr" key={label}>
              <Box component="th" scope="row" sx={{ ...cell, fontWeight: 500 }}>{label}</Box>
              <Box component="td" sx={{ ...cell, ...type.mono }}>{keys}</Box>
              <Box component="td" sx={cell}>{pad}</Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}

/** A setting with a few values: one button that reads the value and steps to the next on a press, as the game's own Settings row does. */
function StepButton({ label, value, onStep }: { label: string; value: string; onStep: () => void }) {
  return (
    <Button
      variant="outlined"
      onClick={onStep}
      aria-label={`${label}: ${value}`}
      sx={{ minWidth: 96, minHeight: 40, textTransform: 'none', color: tokens.colors.text.primary, borderColor: tokens.colors.border, '&:hover': { borderColor: tokens.colors.border, bgcolor: tokens.colors.background.paper } }}
    >
      {value}
    </Button>
  );
}

interface OptionsProps {
  settings: BrawlerSettings;
  layouts: BrawlerLayout[];
  rates: string[];
  onSet: (change: Partial<BrawlerSettings>) => void;
}

function OptionsTab({ settings, layouts, rates, onSet }: OptionsProps) {
  const Switch = optionSwitch.use()?.default;
  return (
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2, height: '100%', overflowY: 'auto' }}>
      <Typography sx={{ fontWeight: 600, fontSize: '1rem', mb: 1 }}>
        Quick settings
      </Typography>
      <SettingRows />
      <SettingRow
        icon={<SpeedIcon sx={{ fontSize: 20 }} />}
        label="Speed"
        control={<StepButton label="Speed" value={rates[settings.speed] ?? rates[0]} onStep={() => onSet({ speed: (settings.speed + 1) % rates.length })} />}
      />
      <SettingRow
        icon={<GamepadIcon sx={{ fontSize: 20 }} />}
        label="Buttons"
        control={<StepButton label="Buttons" value={(layouts[settings.buttons] ?? layouts[0]).name} onStep={() => onSet({ buttons: (settings.buttons + 1) % layouts.length })} />}
      />
      <SettingRow
        icon={<GoreIcon sx={{ fontSize: 20 }} />}
        label="Gore"
        control={Switch ? (
          <Switch checked={settings.gore} slotProps={{ input: { 'aria-label': 'Gore' } }} onChange={(event) => onSet({ gore: event.target.checked })} size="small" />
        ) : <Box sx={{ width: 40, height: 24, flexShrink: 0 }} />}
      />
    </Box>
  );
}

type PanelTab = 'controls' | 'options';

interface BrawlerPanelProps extends OptionsProps {
  width: number;
  isMobile?: boolean;
  /** Inside the phone's menu: full width, no rule, no pause button (the menu is the pause). */
  embedded?: boolean;
  /** A fight is on and can be paused: the panel's foot carries the button. */
  onPause?: (event: MouseEvent<HTMLElement>) => void;
}

export function BrawlerPanel({ width, isMobile = false, embedded = false, onPause, settings, layouts, rates, onSet }: BrawlerPanelProps) {
  const tabHeight = isMobile ? 56 : 48;
  const [tab, setTab] = useState<PanelTab>('controls');
  const tabsId = useId();
  const tabProps = (value: PanelTab) => ({ value, id: `${tabsId}-${value}`, 'aria-controls': `${tabsId}-panel` });
  const layout = layouts[settings.buttons] ?? layouts[0];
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
          value={tab}
          onChange={(_, value) => setTab(value)}
          variant="fullWidth"
          aria-label="Game panel"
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
          <Tab {...tabProps('controls')} label="Controls" />
          <Tab {...tabProps('options')} label="Options" />
        </Tabs>
      </Box>

      <Box role="tabpanel" id={`${tabsId}-panel`} aria-labelledby={`${tabsId}-${tab}`} sx={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
        {tab === 'controls' && <ControlsTab layout={layout} />}
        {tab === 'options' && <OptionsTab settings={settings} layouts={layouts} rates={rates} onSet={onSet} />}
      </Box>

      {/* The pause, for a pointer: the keys and a controller have their own. */}
      {onPause && !embedded && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 2, flexShrink: 0, borderTop: rowBorder }}>
          <Button
            variant="contained"
            onClick={onPause}
            aria-label="Pause"
            sx={{
              minWidth: 56,
              minHeight: 44,
              bgcolor: tokens.colors.warning,
              color: tokens.colors.background.default,
              // Holds its colour under MUI's contained hover; nothing else changes.
              '&:hover': { bgcolor: tokens.colors.warning },
            }}
          >
            <PauseIcon />
          </Button>
        </Box>
      )}
    </Box>
  );
}
