/**
 * The thumbs' controls for the brawler: the pad and the four buttons, the
 * shell's own. The game's page has a deck of its own that is not brought
 * over (cloud task 80); this one presses the same buttons through the seam
 * (`game.button`), in the same places and at the same sizes, drawn from the
 * cabinet's colours.
 *
 * The pad is one thumb and eight ways: where the thumb is from the pad's
 * middle says which ways are held, and lifting it lets them all go. A button
 * is held for as long as a finger is on it. Nothing here moves on its own:
 * the pad's stud is where the thumb is, with no glide, and a button is lit
 * or it is not.
 *
 * The words on the buttons are a fixed size. They sit inside a control whose
 * size is the thumb's, so they do not follow the reader's text size as the
 * rest of the shell does.
 *
 * NEVER DIE GUY
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import type { BrawlerButton, BrawlerGame } from 'virtual:ndg-brawler';
import { tokens } from '../../theme';
import { SCORE_COLOR } from '../table/palette';
import { DECK } from './fit';

const WAYS = ['left', 'right', 'up', 'down'] as const;

/** The stud's place for the ways held, as a share of the pad's width from its middle. */
function studAt(dir: string): { x: number; y: number } {
  const x = dir.includes('l') ? -1 : dir.includes('r') ? 1 : 0;
  const y = dir.includes('u') ? -1 : dir.includes('d') ? 1 : 0;
  const reach = x && y ? 0.19 : 0.26;
  return { x: x * reach, y: y * reach };
}

function Pad({ game, size }: { game: BrawlerGame; size: number }) {
  const [dir, setDir] = useState('');
  const pointer = useRef<number | null>(null);
  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const r = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (r.left + r.width / 2);
    const dy = event.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    const dead = r.width * 0.12;
    const left = d > dead && dx < -d * 0.38;
    const right = d > dead && dx > d * 0.38;
    const up = d > dead && dy < -d * 0.38;
    const down = d > dead && dy > d * 0.38;
    game.button('left', left); game.button('right', right); game.button('up', up); game.button('down', down);
    setDir((up ? 'u' : down ? 'd' : '') + (left ? 'l' : right ? 'r' : ''));
  };
  const end = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== pointer.current) return;
    pointer.current = null;
    for (const way of WAYS) game.button(way, false);
    setDir('');
  };
  // A thumb still down as the deck goes (the fight ends under it, the phone turns) lets go with it:
  // no pointerup comes to a pad that is gone, and the game would walk on into the next run.
  useEffect(() => () => { for (const way of WAYS) game.button(way, false); }, [game]);
  const stud = studAt(dir);
  const arm = Math.round(size * 0.24);
  const inset = Math.round(size * 0.14);
  const studSize = Math.round(size * 0.22);
  return (
    <Box
      role="group"
      aria-label="Move"
      onPointerDown={(event) => {
        game.touch();
        pointer.current = event.pointerId;
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* a pointer that is already gone */ }
        move(event);
        event.preventDefault();
      }}
      onPointerMove={(event) => { if (event.pointerId === pointer.current) { move(event); event.preventDefault(); } }}
      onPointerUp={end}
      onPointerCancel={end}
      onContextMenu={(event) => event.preventDefault()}
      sx={{
        position: 'relative',
        flexShrink: 0,
        borderRadius: '50%',
        border: `2px solid ${tokens.colors.border}`,
        bgcolor: tokens.colors.background.paper,
        touchAction: 'none',
        pointerEvents: 'auto',
      }}
      style={{ width: size, height: size }}
    >
      {/* The cross, and the stud where the thumb is. */}
      <Box aria-hidden sx={{ position: 'absolute', left: '50%', bgcolor: tokens.colors.border }} style={{ top: inset, bottom: inset, width: arm, marginLeft: -arm / 2 }} />
      <Box aria-hidden sx={{ position: 'absolute', top: '50%', bgcolor: tokens.colors.border }} style={{ left: inset, right: inset, height: arm, marginTop: -arm / 2 }} />
      <Box
        aria-hidden
        sx={{ position: 'absolute', left: '50%', top: '50%', bgcolor: tokens.colors.text.primary }}
        style={{ width: studSize, height: studSize, marginLeft: -studSize / 2 + stud.x * size, marginTop: -studSize / 2 + stud.y * size }}
      />
    </Box>
  );
}

interface KeyProps {
  game: BrawlerGame;
  name: BrawlerButton;
  label: string;
  size: number;
  right: number;
  bottom: number;
  /** The special: outlined and lit in the colour of what scores, as the game's page has it. */
  marked?: boolean;
}

function Key({ game, name, label, size, right, bottom, marked = false }: KeyProps) {
  const [on, setOn] = useState(false);
  const ink = marked ? SCORE_COLOR : tokens.colors.text.primary;
  // A finger still on the button as the deck goes lets it go, as the pad does.
  useEffect(() => () => { game.button(name, false); }, [game, name]);
  const up = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    game.button(name, false);
    setOn(false);
    event.preventDefault();
  }, [game, name]);
  return (
    <Box
      component="button"
      type="button"
      onPointerDown={(event: React.PointerEvent<HTMLButtonElement>) => {
        if (event.pointerType !== 'mouse') game.touch();
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* a pointer that is already gone */ }
        game.button(name, true);
        setOn(true);
        event.preventDefault();
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(event: React.MouseEvent) => event.preventDefault()}
      // A key or a switch pressing the button: one press, down and up. A finger's own click has already been a press.
      onClick={(event: React.MouseEvent) => { if (event.detail === 0) { game.button(name, true); game.button(name, false); } }}
      sx={{
        position: 'absolute',
        borderRadius: '50%',
        border: '2px solid',
        p: 0,
        fontFamily: tokens.fonts.primary,
        fontSize: 13,
        lineHeight: 1,
        fontWeight: 500,
        touchAction: 'none',
        pointerEvents: 'auto',
        cursor: 'pointer',
        '&:focus-visible': { outline: `2px solid ${tokens.colors.text.primary}`, outlineOffset: 2 },
      }}
      style={{ width: size, height: size, right, bottom, borderColor: ink, backgroundColor: on ? ink : tokens.colors.background.paper, color: on ? tokens.colors.background.default : ink }}
    >
      {label}
    </Box>
  );
}

interface TouchDeckProps {
  game: BrawlerGame;
  /** Under the screen, or over its side margins (fit.ts). */
  layout: 'under' | 'sides';
  /** The deck's size against its full one. */
  scale: number;
}

export function TouchDeck({ game, layout, scale }: TouchDeckProps) {
  const px = (value: number) => Math.round(value * scale);
  const keys = { width: px(DECK.keys.width), height: px(DECK.keys.height) };
  return (
    <Box
      data-deck={layout}
      sx={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        // The deck lies over the stage; only its two halves take a finger.
        pointerEvents: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitTapHighlightColor: 'transparent',
      }}
      style={{ padding: DECK.edge, top: layout === 'sides' ? 0 : undefined }}
    >
      <Pad game={game} size={px(DECK.pad)} />
      <Box sx={{ position: 'relative', flexShrink: 0 }} style={keys}>
        <Key game={game} name="s" label="Special" size={px(DECK.small)} right={px(14)} bottom={px(100)} marked />
        <Key game={game} name="d" label="Dash" size={px(DECK.small)} right={px(98)} bottom={px(96)} />
        <Key game={game} name="b" label="Jump" size={px(DECK.jump)} right={px(100)} bottom={px(6)} />
        <Key game={game} name="a" label="Hit" size={px(DECK.hit)} right={0} bottom={0} />
      </Box>
    </Box>
  );
}
