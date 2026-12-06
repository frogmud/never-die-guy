/**
 * Play: the brawler in the cabinet (cloud task 80; the creator's Play route
 * requirements of December 4, 2026, step 3). /play opens on the game's own
 * ready screen, with no title, no attract screen and no second Start: the
 * lead stands ready, Head out is the one filled action and has the focus, and
 * one confirm starts the skyway. Roll dice and Shop are two quiet actions
 * under it, the shell's own.
 *
 * The game is K-Crew through JC (apps/game-brawler), built in from its own
 * sources (brawler-plugin.ts) and run through its one seam: this screen is
 * its host. The game owns its screen, its keys and, on the street, the
 * controller. The shell owns everything around the screen: the frame
 * (CabinetFrame.tsx, the table's own), the panel with the controls and the
 * settings, the phone's bar and its one button, the thumbs' pad and buttons,
 * the pause, the receipt and the shop. The site's skyway is the game's first
 * stage: a run ends at the Stairs door, and may be tried again without end.
 *
 * What the seam is told and asked:
 * - the sound is the site's Sound effects switch, and the motion its
 *   Animations switch and Reduced motion, asked every frame;
 * - the controller is the game's on the street and the shell's everywhere
 *   else (ready, the pause, the shop, the receipt), so one press is never
 *   both a menu's and a punch;
 * - the pause is the shell's, with no card of the game's own. Looking away
 *   from the tab pauses a fight.
 *
 * The shop, the phone's menu and the pause are detours with a history entry
 * each (detour.ts), so the browser's Back closes what is open before it
 * leaves Play; the dice table is a detour with its own address (PlayTable.tsx).
 * The lead chosen stays chosen through all of them.
 *
 * Nothing is kept past the tab but the game's four settings, in the game's
 * one record. A run is settled once, at its receipt (settle.ts): its bills go
 * into the tab's purse and a clear is weighed against the tab's best for its
 * lead. A run that is left, or lost to a refresh, pays nothing.
 *
 * NEVER DIE GUY
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { Brawler, BrawlerGame, BrawlerLead, BrawlerReceipt, BrawlerSettings } from 'virtual:ndg-brawler';
import { tokens } from '../../theme';
import { useIsMobile } from '../../components/ds';
import { useGameSettings } from '../../contexts/GameSettingsContext';
import { useSettings } from '../../contexts/SettingsContext';
import { useSoundContext } from '../../contexts/SoundContext';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';
import { usePurse } from '../../data/player/wallet';
import { srOnly } from '../../utils/sr-only';
import { GAME_PATH, TABLE_PATH } from '../table/arcade';
import { CabinetFrame, SIDEBAR_WIDTH } from '../table/CabinetFrame';
import { HistoryLine, PhoneMenu } from '../table/PhoneChrome';
import { TablePauseDialog } from '../table/TablePauseDialog';
import { optionSwitch } from '../table/late-pieces';
import { type } from '../table/type';
import type { GameKeyHandlers } from '../table/useGameKeys';
import { useGamepad } from '../table/useGamepad';
import { BrawlerPanel } from './BrawlerPanel';
import { FROM_PLAY, OPENED_TABLE, clearOpener, isDetourEntry, noteOpener, openedTable, peekOpener, pushDetour, type Detour } from './detour';
import { fitScreen, type ScreenFit } from './fit';
import { ReceiptCard } from './ReceiptCard';
import { openTill, type Settled } from './settle';
import { ShopView } from './ShopView';
import { TouchDeck } from './TouchDeck';

/** The game, once its file is in and its sources have run. One for the page's life: the lead chosen lives in it. */
let booted: Brawler | null = null;
/** Asks for the game's file. App.tsx asks as the route's own code is asked for, so the two arrive together. */
export const loadBrawler = () => import('virtual:ndg-brawler').then((module) => (booted ??= module.boot()));

/** What the pause says leaving ends. The table's lines, with the brawler's word for a go at the skyway. */
export const PAUSE_LINE = 'This ends the current run.';
export const MENU_LINE = 'Leaving ends the current run.';
/** The screen's name for a screen reader, the game's page's own. */
const SCREEN_LABEL = 'K-Crew through JC, a side-scrolling fighting game';
/** A phone on its side: too short for the desk's layout, and played with thumbs. */
const SIDEWAYS = '(pointer: coarse) and (max-height: 540px)';

/** Where the game is, the pause aside. */
type Under = 'ready' | 'street' | 'receipt';

/** A controller for the shell's own screens, mounted only while the controller is the shell's. */
function ShellPad({ handlers }: { handlers: GameKeyHandlers }) {
  useGamepad(handlers, true);
  return null;
}

const quietSx = {
  ...type.body1,
  fontWeight: 500,
  color: tokens.colors.text.primary,
  bgcolor: tokens.colors.background.default,
  border: `1px solid ${tokens.colors.border}`,
  borderRadius: 2,
  px: 2,
  minWidth: 96,
  cursor: 'pointer',
  pointerEvents: 'auto',
  whiteSpace: 'nowrap',
  '&:focus-visible': { outline: `2px solid ${tokens.colors.text.primary}`, outlineOffset: 2 },
} as const;

/** A control with no drawing of its own, laid over the game's: the picture is the screen's, the press and the focus ring are the shell's. */
const overSx = {
  position: 'absolute',
  p: 0,
  border: 'none',
  bgcolor: 'transparent',
  cursor: 'pointer',
  pointerEvents: 'auto',
  '&:focus-visible': { outline: `2px solid ${tokens.colors.text.primary}`, outlineOffset: 2 },
} as const;

interface ReadyControlsProps {
  brawler: Brawler;
  fit: ScreenFit;
  lead: BrawlerLead;
  onGo: () => void;
  onLead: (way: 'left' | 'right') => void;
  onDice: () => void;
  onShop: () => void;
}

/**
 * Ready's controls, over the game's own ready screen. The game draws the lead,
 * the two arrows and Head out; these are the same things as controls a
 * keyboard, a switch and a screen reader can reach, in the places the game
 * drew them. Roll dice and Shop stand in the foot the game leaves empty for
 * them (`READY.rows`), at a size of their own.
 */
function ReadyControls({ brawler, fit, lead, onGo, onLead, onDice, onShop }: ReadyControlsProps) {
  const { READY, HEROES, W, H } = brawler;
  const s = fit.scale;
  const go = useRef<HTMLButtonElement>(null);
  const dice = useRef<HTMLButtonElement>(null);
  const shop = useRef<HTMLButtonElement>(null);
  // On arrival the focus is on Head out, or on the action a detour was opened from when that detour has just closed
  // (detour.ts keeps the note). It is read here and let go a moment later, so a development build's doubled effect
  // reads the same note twice. After that the focus is the player's.
  useEffect(() => {
    const from = peekOpener();
    (from === 'dice' ? dice : from === 'shop' ? shop : go).current?.focus();
    const done = window.setTimeout(clearOpener, 0);
    return () => window.clearTimeout(done);
  }, []);
  const hero = HEROES[lead];
  // The arrows are small on the screen; a finger gets 40px around each, held inside the screen's edges.
  const arrow = (x: number) => ({ left: Math.min(Math.max(0, x * s - 20), W * s - 40), top: (READY.y - 36) * s - 20, width: 40, height: 40 });
  // Head out's box is the frame the game draws round it; under 40px tall, the press reaches past it above.
  const frame = { left: (READY.btn.x - 2) * s, top: (READY.btn.y - 2) * s, width: (READY.btn.w + 4) * s, height: (READY.btn.h + 4) * s };
  const reach = Math.max(0, 40 - frame.height);
  const foot = (H - READY.rows.y) * s;
  return (
    <Box sx={{ position: 'absolute', pointerEvents: 'none' }} style={{ left: fit.left, top: fit.top, width: fit.width, height: fit.height }}>
      <Box id="play-lead" aria-live="polite" sx={srOnly}>{`${hero.name}. ${hero.role.join(' ')}. ${hero.move}.`}</Box>
      <Box component="button" type="button" aria-label="Previous lead" onClick={() => onLead('left')} sx={overSx} style={arrow(18)} />
      <Box component="button" type="button" aria-label="Next lead" onClick={() => onLead('right')} sx={overSx} style={arrow(W - 19)} />
      <Box
        component="button"
        type="button"
        ref={go}
        aria-describedby="play-lead"
        onClick={onGo}
        sx={{ ...overSx, '&::before': { content: '""', position: 'absolute', left: 0, right: 0, bottom: 0, top: 'calc(-1 * var(--reach, 0px))' } }}
        style={{ ...frame, ['--reach' as string]: `${reach}px` }}
      >
        <Box component="span" sx={srOnly}>{READY.go}</Box>
      </Box>
      <Box sx={{ position: 'absolute', left: 0, right: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }} style={{ top: READY.rows.y * s, height: foot }}>
        <Box component="button" type="button" ref={dice} onClick={onDice} sx={quietSx} style={{ minHeight: foot >= 52 ? 48 : 40 }}>Roll dice</Box>
        <Box component="button" type="button" ref={shop} onClick={onShop} sx={quietSx} style={{ minHeight: foot >= 52 ? 48 : 40 }}>Shop</Box>
      </Box>
    </Box>
  );
}

export function PlayScreen() {
  usePageTitle(PAGE_TITLES.play);
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const sideways = useMediaQuery(SIDEWAYS, { noSsr: true });
  // The phone's layout: the stage to its edges, the bar under it, the panel behind the bar's button.
  const compact = isMobile || sideways;
  const { soundEnabled, playUIClick } = useSoundContext();
  const { animationsEnabled } = useGameSettings();
  const { reducedMotion } = useSettings();
  const purse = usePurse();

  const [brawler, setBrawler] = useState<Brawler | null>(booted);
  const [failed, setFailed] = useState<unknown>(null);
  const [game, setGame] = useState<BrawlerGame | null>(null);
  const [under, setUnder] = useState<Under>('ready');
  const [lead, setLead] = useState<BrawlerLead>('ndg');
  const [receipt, setReceipt] = useState<BrawlerReceipt | null>(null);
  const [settled, setSettled] = useState<Settled | null>(null);
  const [settings, setSettings] = useState<BrawlerSettings | null>(null);
  const [detour, setDetour] = useState<Detour | null>(null);
  // Thumbs: known from the pointer the device says it has, or from the first finger on the screen.
  const coarse = useMediaQuery('(pointer: coarse)', { noSsr: true });
  const [touched, setTouched] = useState(false);
  const thumbs = coarse || touched;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<BrawlerGame | null>(null);
  // What the seam's questions read, and what its news is weighed against: always the latest, never a render behind.
  const live = useRef({ sound: soundEnabled, calm: reducedMotion || !animationsEnabled, under: 'ready' as Under, street: false, detour: null as Detour | null });
  live.current.sound = soundEnabled;
  live.current.calm = reducedMotion || !animationsEnabled;

  // ---- the game's file ----
  useEffect(() => {
    if (brawler) return;
    let gone = false;
    loadBrawler().then((it) => { if (!gone) setBrawler(it); }, (error: unknown) => { if (!gone) setFailed(error ?? new Error('The game did not load')); });
    return () => { gone = true; };
  }, [brawler]);
  // The switches in the panel's Options are a late piece; the panel is a press away.
  useEffect(() => { optionSwitch.preload(); }, []);

  // Back from the dice table, by Done or by the browser's Back: the entry carries Roll dice's mark. It becomes the note
  // ready's controls read for their focus, and the entry is wiped, so the next arrival is an arrival.
  const fromTable = openedTable(location.state);
  useLayoutEffect(() => {
    if (!fromTable) return;
    noteOpener('dice');
    navigate(GAME_PATH, { replace: true, state: null });
  }, [fromTable, navigate]);

  // ---- the detours ----
  const open = useCallback((which: Detour) => {
    live.current.detour = which;
    pushDetour();
    setDetour(which);
    // The game holds still under a detour: ready, a fight and the receipt alike.
    gameRef.current?.pause();
  }, []);
  // Closing, for whoever asked: the state first, so nothing shows for a frame after it, then the step off the entry.
  const finish = useCallback(() => {
    const was = live.current.detour;
    if (!was) return;
    live.current.detour = null;
    setDetour(null);
    // Ready's controls come back as the shop goes, with the focus on what opened it.
    if (was === 'shop') noteOpener('shop');
    gameRef.current?.resume();
  }, []);
  const close = useCallback(() => {
    finish();
    if (isDetourEntry(window.history.state)) window.history.back();
  }, [finish]);
  // The browser's Back, on a detour's entry or past it, closes the detour.
  useEffect(() => {
    window.addEventListener('popstate', finish);
    return () => window.removeEventListener('popstate', finish);
  }, [finish]);

  // ---- the seam ----
  useEffect(() => {
    const screen = canvasRef.current;
    if (!brawler || !screen) return;
    const now = live.current;
    // A run is settled once: ready opens the till, and the first receipt after it closes it.
    const till = openTill();
    const handle = brawler.run(screen, {
      title: false,
      menu: false,
      // The site's skyway: a run ends at the Stairs door.
      lastStage: 0,
      on(state, more) {
        if (state === 'pause') {
          now.street = false;
          // The game paused itself over a fight (Start, or the tab was left): the shell's pause opens.
          if (now.under === 'street' && !now.detour) open('pause');
          return;
        }
        if (state === 'title') return;
        now.under = state;
        now.street = state === 'street';
        setUnder(state);
        if (state === 'ready') till.ready();
        if ('cleared' in more) {
          // The game tells of a receipt again when a menu closes over it: the settlement is the first telling's.
          const paid = till.receipt(more);
          if (paid) setSettled(paid);
          setReceipt(more);
        } else setLead(more.lead);
      },
      sound: () => now.sound,
      calm: () => now.calm,
      pad: () => now.street,
      onTouch: () => setTouched(true),
    });
    gameRef.current = handle;
    // The game is one for the page's life: whatever an earlier visit left it in, this one starts at ready.
    handle.ready();
    setGame(handle);
    setSettings({ ...handle.settings() });
    return () => {
      handle.stop();
      gameRef.current = null;
      now.under = 'ready';
      now.street = false;
      now.detour = null;
    };
  }, [brawler, open]);
  useEffect(() => { if (thumbs) game?.touch(); }, [thumbs, game]);

  // For a test's run and the pictures, as the game's own page has it (`window.__kc`): the stand-in can be asked to play.
  useEffect(() => {
    if (!game) return;
    const hook = { game };
    (window as unknown as { __kc?: unknown }).__kc = hook;
    return () => { const w = window as unknown as { __kc?: unknown }; if (w.__kc === hook) delete w.__kc; };
  }, [game]);

  // ---- the keys that are not the game's here ----
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const now = live.current;
      const field = event.target instanceof Element && !!event.target.closest('input, select, textarea, [contenteditable]');
      // The game's sound key: the site's switch answers for the sound, so the key has no job here.
      if (event.code === 'KeyM' && !field) { event.stopImmediatePropagation(); return; }
      if (event.code !== 'Escape') return;
      // Escape closes the shop, as it closes a dialog.
      if (now.detour === 'shop') { event.preventDefault(); event.stopImmediatePropagation(); close(); return; }
      // At ready the game reads Escape as Start, which heads out. Escape starts nothing. A field's
      // Escape and an open menu's, drawer's or popover's are theirs: the game passes a field by, and an
      // overlay takes the key on its way up, so the page's search and the phone's drawer still close
      // with it (December 5, 2026 review).
      const overlay = event.target instanceof Element && !!event.target.closest('.MuiModal-root, .MuiPopover-root, .MuiPopper-root, [role="dialog"], [role="menu"], [role="listbox"]');
      if (!now.detour && now.under === 'ready' && !field && !overlay) event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [close]);

  // ---- the screen's place in the stage ----
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ width: 0, height: 0, dpr: 1 });
  useLayoutEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const measure = () => {
      const width = node.clientWidth;
      const height = node.clientHeight;
      // A stage that is put away (the receipt, the shop) has no height: the last fit stands.
      if (!(width > 0 && height > 0)) return;
      const dpr = window.devicePixelRatio || 1;
      setStage((was) => (was.width === width && was.height === height && was.dpr === dpr ? was : { width, height, dpr }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const fit = useMemo(() => fitScreen(stage, stage.dpr, thumbs), [stage, thumbs]);

  // ---- what the controls do ----
  const press = useCallback((name: 'left' | 'right' | 'a') => {
    const handle = gameRef.current;
    if (!handle) return;
    handle.button(name, true);
    handle.button(name, false);
  }, []);
  // Head out: the game takes no confirm in ready's first moments, so a confirm that comes then is pressed until it lands.
  const going = useRef(0);
  const headOut = useCallback(() => {
    window.cancelAnimationFrame(going.current);
    let tries = 0;
    const go = () => {
      const handle = gameRef.current;
      if (!handle || handle.state() !== 'ready' || live.current.detour) return;
      handle.button('a', true);
      handle.button('a', false);
      if (++tries < 20) going.current = window.requestAnimationFrame(go);
    };
    go();
  }, []);
  useEffect(() => () => window.cancelAnimationFrame(going.current), []);
  const rollDice = useCallback(() => {
    playUIClick();
    // Play's own entry is marked, so coming back to it puts the focus on this button again.
    navigate(GAME_PATH, { replace: true, state: OPENED_TABLE });
    navigate(TABLE_PATH, { state: FROM_PLAY });
  }, [navigate, playUIClick]);
  const openShop = useCallback(() => { playUIClick(); open('shop'); }, [open, playUIClick]);
  // The button that opens a menu takes the focus first, so the menu's close hands it back there: a tap in Safari
  // leaves the focus where it was, and the menu would give it back to Head out.
  const openBar = useCallback((event: MouseEvent<HTMLElement>) => { event.currentTarget.focus(); playUIClick(); open(live.current.under === 'street' ? 'pause' : 'menu'); }, [open, playUIClick]);
  const pause = useCallback((event: MouseEvent<HTMLElement>) => { event.currentTarget.focus(); open('pause'); }, [open]);
  // Leaving a run: back to ready with the same lead, and the pause closed.
  const leave = useCallback(() => { gameRef.current?.ready(); close(); }, [close]);
  const again = useCallback(() => { playUIClick(); gameRef.current?.ready(); }, [playUIClick]);
  const set = useCallback((change: Partial<BrawlerSettings>) => {
    const handle = gameRef.current;
    if (!handle) return;
    playUIClick();
    handle.set(change);
    setSettings({ ...handle.settings() });
  }, [playUIClick]);

  const view = detour === 'shop' ? 'shop' : under === 'receipt' && receipt ? 'receipt' : 'screen';
  const fighting = under === 'street';
  const paused = detour === 'pause';
  // Ready's controls stay up under the phone's menu, which covers them, so its close hands the focus back to the bar.
  const atReady = view === 'screen' && under === 'ready';

  // The controller is the shell's wherever the game does not have it: left and right change the lead at ready.
  const leadByPad = atReady && !detour;
  const padHandlers = useMemo<GameKeyHandlers>(() => (leadByPad ? { onLeft: () => press('left'), onRight: () => press('right') } : {}), [leadByPad, press]);

  // The game's file did not arrive: the page's own boundary says so, as it does for any page's code.
  if (failed) throw failed;

  const panel = brawler && settings && (
    <BrawlerPanel
      width={SIDEBAR_WIDTH}
      isMobile={compact}
      embedded={compact}
      settings={settings}
      layouts={brawler.LAYOUTS}
      rates={brawler.RATE_NAMES}
      onSet={set}
      onPause={fighting && !detour ? pause : undefined}
    />
  );
  const wallet = purse.bills > 0 ? `Wallet ${purse.bills}` : 'Nothing is saved past this tab';

  return (
    <CabinetFrame
      phone={compact}
      bleed={compact}
      align="top"
      scroll={view !== 'screen'}
      bar={(
        <HistoryLine
          label={fighting ? 'Pause' : 'Menu'}
          text={fighting && brawler ? brawler.HEROES[lead].name : 'Controls and options'}
          empty={false}
          detail={wallet}
          onClick={openBar}
        />
      )}
      panel={compact ? (
        <PhoneMenu paused={paused} menuOpen={detour === 'menu'} onClose={close} onQuit={leave} line={MENU_LINE}>
          {panel}
        </PhoneMenu>
      ) : (
        // The panel's place is held while the game's file arrives, so the stage does not move when it lands.
        panel || <Box sx={{ width: SIDEBAR_WIDTH, flexShrink: 0, bgcolor: tokens.colors.background.paper, borderLeft: `1px solid ${tokens.colors.border}` }} />
      )}
      over={<TablePauseDialog open={paused && !compact} onResume={close} onQuit={leave} line={PAUSE_LINE} />}
    >
      <Typography component="h1" sx={srOnly}>{PAGE_TITLES.play}</Typography>
      {!fighting || detour ? <ShellPad handlers={padHandlers} /> : null}

      {/* The screen's stage. It stays mounted under the receipt and the shop, put away, since the game is bound to its canvas. */}
      <Box
        ref={stageRef}
        data-play-stage={view}
        sx={{ position: 'relative', width: '100%', flexShrink: 0, overflow: 'hidden' }}
        style={view === 'screen' ? { height: '100%' } : { height: 0, visibility: 'hidden' }}
      >
        <Box
          component="canvas"
          ref={canvasRef}
          width={256}
          height={224}
          role="img"
          aria-label={SCREEN_LABEL}
          sx={{ position: 'absolute', display: 'block', bgcolor: tokens.colors.background.default, imageRendering: 'pixelated', touchAction: 'none', outline: 'none' }}
          style={{ left: fit.left, top: fit.top, width: fit.width, height: fit.height }}
        />
        {atReady && brawler && game && (
          <ReadyControls brawler={brawler} fit={fit} lead={lead} onGo={headOut} onLead={press} onDice={rollDice} onShop={openShop} />
        )}
        {thumbs && fighting && game && fit.deck !== 'none' && <TouchDeck game={game} layout={fit.deck} scale={fit.deckScale} />}
      </Box>

      {view === 'receipt' && receipt && <ReceiptCard receipt={receipt} settled={settled} wallet={purse.bills} onAgain={again} />}
      {view === 'shop' && <ShopView wallet={purse.bills} onDone={close} />}
    </CabinetFrame>
  );
}
