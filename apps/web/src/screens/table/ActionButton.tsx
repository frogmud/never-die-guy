/**
 * The cabinet's button, its colours and the stage's width: what every game in
 * the cabinet draws its controls from. They were the machine's own
 * (TableMachine.tsx) until December 5, 2026, when the brawler took the stage
 * beside the table (cloud task 80); they stand apart so a game that wears the
 * cabinet does not carry the dice table with it. TableMachine.tsx still hands
 * them on under the same names.
 *
 * NEVER DIE GUY
 */

import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { tokens } from '../../theme';
import { type } from './type';
import { RESUME_COLOR } from './palette';

// Red to risk, yellow to keep. Blue is the pause's Resume alone since November
// 19, 2026: a button that moves the game on is green (`NEXT_COLOR`).
export const BUTTON_COLORS = {
  go: RESUME_COLOR,
  press: tokens.colors.primary,
  bank: tokens.colors.warning,
} as const;

/**
 * The decision the last pointer went down on. One record for every action
 * button: a press that began on Bank in one decision must not land as Next
 * in the settle that replaced it (the countdown, or the house, can move the
 * state under a finger, and a phone's click arrives after the touch ends).
 * A click with no pointer behind it (a keyboard, assistive tech) is never
 * guarded, and nothing is delayed.
 */
let gesture: string | null = null;

/** Large rounded button. It brightens under the pointer and otherwise holds still. */
export function ActionButton({
  label,
  color,
  onClick,
  type: buttonType = 'button',
  disabled,
  focusOnMount,
  textColor,
  instance,
  height,
  quiet,
}: {
  label: string;
  color: string;
  /** Absent on a submit button: the form's onSubmit is its one path, for a click and for Enter in a field alike. */
  onClick?: () => void;
  /** A plain button unless it is a form's submit (the pass-and-play names form's Start, October 17, 2026). */
  type?: 'button' | 'submit';
  disabled?: boolean;
  focusOnMount?: boolean;
  textColor?: string;
  /** The decision this button belongs to; a pointer gesture from another one is dropped. */
  instance?: string;
  /** A fixed height in place of the 64 / 56 default, for a cabinet on a height budget. */
  height?: number;
  /** A second choice beside a filled one (the start screen's Settings): an outline, the UI face, no shadow. */
  quiet?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusOnMount) ref.current?.focus();
  }, [focusOnMount]);
  const press = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (instance !== undefined && event.detail !== 0 && gesture !== null && gesture !== instance) {
      gesture = null;
      return;
    }
    gesture = null;
    onClick?.();
  };

  return (
    <Box
      ref={ref}
      component="button"
      // Never a submit button by accident: inside the pass-and-play names
      // form, Back would submit it (TS3, October 17, 2026); Start says so.
      type={buttonType}
      onPointerDown={() => { gesture = instance ?? null; }}
      onClick={press}
      disabled={disabled}
      sx={{
        ...(quiet ? { ...type.body1, fontWeight: 500 } : type.display2),
        color: textColor ?? tokens.colors.text.primary,
        bgcolor: disabled ? tokens.colors.background.elevated : color,
        border: quiet ? `1px solid ${tokens.colors.border}` : 'none',
        borderRadius: 2,
        px: 3,
        py: height || quiet ? 0 : 1.5,
        minHeight: height ?? (quiet ? 48 : { xs: 64, sm: 56 }),
        minWidth: 120,
        flex: quiet ? 'none' : 1,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        boxShadow: disabled || quiet ? 'none' : '0 4px 0 rgba(0,0,0,0.35)',
        // Nothing changes on hover but the cursor, and nothing lifts or nudges
        // on a press (quiet interaction states; the creator, October 10, 2026):
        // the shape, the shadow and the words already say button.
        '&:focus-visible': {
          outline: `2px solid ${tokens.colors.text.primary}`,
          outlineOffset: 2,
        },
      }}
    >
      {label}
    </Box>
  );
}

// The stage used to cap the machine at a fixed height and scroll past it;
// since September 27, 2026 the desktop machine is zoomed to the height it
// has (useFitZoom) and the phone fits by its tiers, so there is no cap.
/** The centre's width: the old globe stage was 620 wide at 1200; this sits a step above it. */
export const STAGE_WIDTH = { xs: '100%', sm: 640, md: 760 } as const;
