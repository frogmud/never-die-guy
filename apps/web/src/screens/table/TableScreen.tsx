/**
 * The dice table, in the cabinet's frame (CabinetFrame.tsx): a thin progress
 * strip over a centered stage, with the tabbed sidebar on the right (a menu
 * on a phone). On the site it is the table at /play/table, a detour from the
 * brawler's ready screen (arcade.ts, screens/play/); in the standalone game
 * it is the game.
 *
 * State is the pure reducer from the engine. The RNG lives in a ref and is
 * only advanced inside event handlers and the house driver, never in render.
 * No router, no absolute asset paths, no timers.
 *
 * NEVER DIE GUY
 */

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { createSeededRng, type SeededRng } from '@ndg/ai-engine/seeded-rng';
import {
  createTableState,
  depositFor,
  housePolicy,
  nextDice,
  outcomeLabel,
  tableReducer,
  type TableMode,
  type TableState,
} from '@ndg/ai-engine/ceelo-table';
import { tokens } from '../../theme';
import { useIsMobile } from '../../components/ds';
import { useGameSettings } from '../../contexts/GameSettingsContext';
import { useSoundContext } from '../../contexts/SoundContext';
import { haptic } from '../../utils/haptics';
import { AttractScreen } from './AttractScreen';
import type { StartLink } from './StartScreen';
import { TableMachine } from './TableMachine';
import { CabinetFrame, SIDEBAR_WIDTH } from './CabinetFrame';
import { FIT_ZOOM_FLOOR, useFitZoom } from './useFitZoom';
import { DICE_ANIMATION_MS } from './DiceRow';
import { TableSidebar, type TabAsk, type TableFeedEntry } from './TableSidebar';
import { roundEntry } from './table-view';
import { TablePauseDialog } from './TablePauseDialog';
import { SettingsDialog } from './SettingsDialog';
import { HistoryLine, PhoneMenu } from './PhoneChrome';
import { MatchOverCard } from './MatchOverCard';
import { useGameKeys } from './useGameKeys';
import { useGamepad } from './useGamepad';
import { mascotFor, talkFor } from './mascots';
import { trackEvent } from '../../analytics';
import { readPurse, writePurse } from '../../data/player/wallet';
import type { AdMoment } from '../../data/hero-corp-ads';
import { breaks, optionSwitch, preloadLatePieces } from './late-pieces';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';

const FEED_LIMIT = 40;

function newSeed(): string {
  return `table-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

/** What the ad after a match answers: how the count went for the person, or the offer they took. */
function tableMoment(state: TableState): AdMoment {
  if (state.contract) return 'soul';
  if (state.winner === null || state.winner === 'tie') return 'rematch';
  const winning = state.seats[state.winner];
  if (winning.isHouse) {
    const last = [...state.log].reverse().find((row) => !state.seats[row.seat].isHouse);
    return last?.event === 'bust' ? 'bust' : 'loss';
  }
  return state.log.some((row) => !state.seats[row.seat].isHouse && row.stake >= 5) ? 'press' : 'win';
}

function seatLabel(state: TableState, index: 0 | 1): string {
  return state.seats[index].name;
}

function rollEntry(state: TableState): TableFeedEntry | null {
  if (!state.dice) return null;
  const label = outcomeLabel(state.dice);
  const pressed = state.pressCount > 0 && state.phase !== 'turn';
  const tone = label === '4-5-6' ? 'gold' : label === '1-2-3' ? 'bad' : label === 'No pair' ? 'neutral' : pressed && state.lastEvent === 'bust' ? 'bad' : 'neutral';
  return {
    id: `roll-${state.seed}-${state.rollNumber}`,
    text: `${state.dice.join('-')}  ${label}`,
    detail: `${seatLabel(state, state.active)}${pressed ? ' pressed' : ''}`,
    tone,
  };
}

interface TableScreenProps {
  /**
   * Quiet links for the start screen, after the table's own. The website
   * gives none: its navigation is around the machine. The standalone game
   * has no navigation, so its way into the comic is one of these
   * (src/standalone/StandaloneRoot.tsx).
   */
  startLinks?: StartLink[];
  /**
   * The table as a detour inside a cabinet that is another game's (the site's
   * /play/table, from the brawler's ready screen; cloud task 80). `onDone`
   * leaves the table for that game: the count's two buttons read Play again
   * and Done, and leaving a match from its pause leaves the table too, with
   * nothing paid. Absent, the table is the whole game and leaves to its own
   * start screen, as the standalone game has it.
   */
  onDone?: () => void;
}

export function TableScreen({ startLinks, onDone }: TableScreenProps = {}) {
  usePageTitle(PAGE_TITLES.table);
  const [state, dispatch] = useReducer(tableReducer, undefined, () => createTableState(newSeed(), { wallet: readPurse().bills }));
  const stateRef = useRef(state);
  stateRef.current = state;
  const rngRef = useRef<SeededRng>(createSeededRng(state.seed));
  const { animationsEnabled } = useGameSettings();
  const { playDiceRoll, playUIClick, playVictory, playDefeat, playBank, playBust } = useSoundContext();
  const isMobile = useIsMobile();
  // The phone's pause menu; the desktop has the sidebar beside the machine.
  const [menuOpen, setMenuOpen] = useState(false);
  // A tab the start screen asks the panel for, and a count so one ask is told from the next.
  const [tabAsk, setTabAsk] = useState<TabAsk | null>(null);
  const askCount = useRef(0);
  const [paused, setPaused] = useState(false);
  const [feed, setFeed] = useState<TableFeedEntry[]>([]);
  // The start screen's Settings, a dialog over it.
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Tapping the dice outside a roll flicks them. The count only drives the animation.
  const [nudgeKey, setNudgeKey] = useState(0);

  // The ad and the offer arrive after the first screen (late-pieces.ts).
  const between = breaks.use();
  useEffect(preloadLatePieces, []);

  const humanActive = !state.seats[state.active].isHouse;
  const playing = state.phase !== 'attract';
  // The breaks between beats of play, both from the reducer: the ad after a
  // match, the company's offer after a bust at the top of the ladder.
  const adBreak = state.phase === 'break' && state.beat === 'ad';
  const offerOpen = state.phase === 'break' && state.beat === 'offer';
  const canPause = playing && state.phase !== 'matchOver' && state.phase !== 'break';

  // The purse lasts the session; the reducer's wallet is the copy that
  // plays, and every change goes straight back.
  useEffect(() => {
    writePurse({ bills: state.wallet });
  }, [state.wallet]);

  // The mascot on the cabinet for this seed: one of HERO CORP's licensed heroes.
  const mascot = useMemo(() => mascotFor(state.seed), [state.seed]);

  // The roll number whose dice have finished animating. A match starts it
  // over with the roll count: left where the last match ended, it counted the
  // house's first throw as settled before its dice had landed (TS1 in the
  // logic review, October 17, 2026).
  const [settledRoll, setSettledRoll] = useState(0);
  const onSettled = useCallback(() => setSettledRoll(stateRef.current.rollNumber), []);

  const startMatch = useCallback((mode: TableMode, names: [string, string?]) => {
    const seed = newSeed();
    rngRef.current = createSeededRng(seed);
    setPaused(false);
    setSettledRoll(0);
    dispatch({ type: 'NEW_MATCH', mode, names, seed });
    trackEvent('match_start', { mode });
    playUIClick();
  }, [playUIClick]);

  // A throw of the player's own: the dice sound, and in the iPhone app a knock in the hand (utils/haptics.ts),
  // which is motion and so sits behind the Animations switch. The house's throws sound and do not knock.
  const thrown = useCallback(() => {
    playDiceRoll();
    if (animationsEnabled) haptic('throw');
  }, [playDiceRoll, animationsEnabled]);

  const diceTap = useCallback(() => {
    const s = stateRef.current;
    if (s.seats[s.active].isHouse) return;
    if (s.phase === 'turn') {
      dispatch({ type: 'ROLL', dice: nextDice(rngRef.current, s) });
      thrown();
      return;
    }
    setNudgeKey((k) => k + 1);
    playUIClick();
  }, [thrown, playUIClick]);

  const roll = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'turn') return;
    dispatch({ type: 'ROLL', dice: nextDice(rngRef.current, s) });
    thrown();
  }, [thrown]);

  const press = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'decision') return;
    dispatch({ type: 'PRESS', dice: nextDice(rngRef.current, s) });
    thrown();
  }, [thrown]);

  const bank = useCallback(() => {
    if (stateRef.current.phase !== 'decision') return;
    dispatch({ type: 'BANK' });
  }, []);

  const next = useCallback(() => {
    if (stateRef.current.phase !== 'roundOver') return;
    dispatch({ type: 'NEXT_SEAT' });
    playUIClick();
  }, [playUIClick]);

  const attract = useCallback(() => {
    setPaused(false);
    setMenuOpen(false);
    dispatch({ type: 'ATTRACT' });
  }, []);

  // Leaving the table: to its own start screen, or out of it where the table is a detour.
  const leave = onDone ?? attract;

  const rematch = useCallback(() => {
    if (stateRef.current.phase !== 'matchOver') return;
    dispatch({ type: 'REMATCH' });
    trackEvent('ad_break', { surface: 'table' });
    playUIClick();
  }, [playUIClick]);

  // Through the ad: the same seats, a fresh seed. The ad hands nothing on.
  const continueMatch = useCallback(() => {
    const s = stateRef.current;
    startMatch(s.mode, [s.seats[0].name, s.seats[1].name]);
  }, [startMatch]);

  const answerOffer = useCallback((signed: boolean) => {
    dispatch({ type: 'OFFER', signed });
    trackEvent('soul_offer', { action: signed ? 'signed' : 'declined', surface: 'table' });
    playUIClick();
  }, [playUIClick]);

  const pause = useCallback(() => {
    if (canPause) setPaused(true);
  }, [canPause]);
  const resume = useCallback(() => {
    setPaused(false);
    setMenuOpen(false);
  }, []);
  // The phone's one button: pauses the match when there is one to pause,
  // and opens the menu either way.
  const openMenu = useCallback(() => {
    playUIClick();
    pause();
    // The menu opens on Game; only How to play asks for another tab.
    setTabAsk(null);
    setMenuOpen(true);
  }, [pause, playUIClick]);
  // The start screen's How to play: the panel's Rules tab, beside the stage
  // on a desktop and in the menu on a phone.
  const openRules = useCallback(() => {
    playUIClick();
    setTabAsk({ tab: 'rules', n: ++askCount.current });
    if (isMobile) setMenuOpen(true);
  }, [isMobile, playUIClick]);
  // The start screen's Settings: the quick settings in a dialog over the
  // screen, on both viewports (SettingsDialog.tsx).
  const openSettings = useCallback(() => {
    playUIClick();
    // The dialog's two switches are a late piece; ask for them now rather
    // than at the next idle moment, so the rows do not open empty (S3).
    optionSwitch.load().catch(() => undefined);
    setSettingsOpen(true);
  }, [playUIClick]);

  // The house driver. One step per state, keyed so StrictMode's doubled
  // effects cannot roll twice. The house waits for the dice animation to
  // settle before its next step so a person can see each roll land, but the
  // wait is never the only thing moving it: with animations off it steps at
  // once, and a short watchdog covers a settle event that never arrives
  // (a hidden tab, a browser that drops animationend).
  const stepRef = useRef('');
  const houseStep = useCallback(() => {
    const s = stateRef.current;
    if (!s.seats[s.active].isHouse) return;
    const key = `${s.seed}:${s.round}:${s.active}:${s.rollNumber}:${s.phase}`;
    if (stepRef.current === key) return;
    stepRef.current = key;
    if (s.phase === 'turn') {
      dispatch({ type: 'ROLL', dice: nextDice(rngRef.current, s) });
      playDiceRoll();
    } else if (s.phase === 'decision') {
      if (housePolicy(s) === 'PRESS') {
        dispatch({ type: 'PRESS', dice: nextDice(rngRef.current, s) });
        playDiceRoll();
      } else {
        dispatch({ type: 'BANK' });
      }
    }
  }, [playDiceRoll]);

  useEffect(() => {
    // Paused stops the house too; resuming re-runs this and it picks up where it was.
    if (paused || humanActive || state.phase === 'roundOver' || state.phase === 'matchOver' || state.phase === 'break' || state.phase === 'attract') return;
    const firstRoll = state.phase === 'turn' && state.dice === null;
    const settled = !animationsEnabled || settledRoll >= state.rollNumber || (typeof document !== 'undefined' && document.hidden);
    if (firstRoll || settled) {
      houseStep();
      return;
    }
    // Watchdog: the animation is DICE_ANIMATION_MS plus two staggers. Past that
    // and a little grace, take the step regardless.
    const watchdog = window.setTimeout(houseStep, DICE_ANIMATION_MS + 250);
    return () => window.clearTimeout(watchdog);
  }, [paused, humanActive, state.phase, state.dice, state.rollNumber, settledRoll, animationsEnabled, houseStep]);

  // Feed: one line per roll, one per round end. Guarded so StrictMode's
  // doubled effects do not duplicate lines.
  const seenRef = useRef({ seed: '', roll: 0, log: 0 });
  useEffect(() => {
    const seen = seenRef.current;
    if (seen.seed !== state.seed || state.log.length < seen.log) {
      seen.seed = state.seed;
      seen.roll = 0;
      seen.log = 0;
      setFeed([]);
    }
    const entries: TableFeedEntry[] = [];
    if (state.rollNumber !== seen.roll) {
      seen.roll = state.rollNumber;
      const entry = rollEntry(state);
      if (entry) entries.push(entry);
    }
    if (state.log.length !== seen.log) {
      seen.log = state.log.length;
      const entry = roundEntry(state);
      if (entry) entries.push(entry);
    }
    if (entries.length) setFeed((prev) => [...entries.reverse(), ...prev].slice(0, FEED_LIMIT));
  }, [state]);

  // Round and match sounds, once per event.
  const soundedRef = useRef(0);
  useEffect(() => {
    if (state.log.length === soundedRef.current) return;
    soundedRef.current = state.log.length;
    const last = state.log[state.log.length - 1];
    if (!last) return;
    const houseRound = state.seats[last.seat].isHouse;
    if (last.event === 'bust') {
      (houseRound ? playUIClick : playBust)();
      // The player's own bust, in the iPhone app, behind the same switch as the throw's knock.
      if (!houseRound && animationsEnabled) haptic('bust');
    } else if (last.event === 'win') (houseRound ? playBank : playVictory)();
    else if (last.event === 'bank') playBank();
  }, [state.log, state.seats, playBank, playBust, playUIClick, playVictory, animationsEnabled]);

  useEffect(() => {
    if (state.phase !== 'matchOver' || state.winner === null || state.winner === 'tie') return;
    (state.seats[state.winner].isHouse ? playDefeat : playVictory)();
  }, [state.phase, state.winner, state.seats, playDefeat, playVictory]);

  // The count, once per match: who took it and how long it ran.
  useEffect(() => {
    if (state.phase !== 'matchOver' || state.winner === null) return;
    const winner = state.winner === 'tie' ? 'tie' : state.seats[state.winner].isHouse ? 'house' : state.mode === 'solo' ? 'you' : 'player';
    trackEvent('match_over', { winner, rounds: state.round });
  }, [state.phase, state.winner, state.seats, state.mode, state.round]);

  useEffect(() => {
    if (offerOpen) trackEvent('soul_offer', { action: 'shown', surface: 'table' });
  }, [offerOpen]);

  // A break reached before its pieces arrived asks for them at once. If they
  // cannot load (the connection dropped since the table did), the game goes
  // on as it would past the break: the next match, or the offer turned down.
  // Read at the moment the retry fails, not when it was asked for: a player
  // who left the break meanwhile (Escape on the empty stage) is on the start
  // screen, and nothing may start a match from there (TS4, October 17, 2026).
  useEffect(() => {
    if (between || !(adBreak || offerOpen)) return;
    breaks.load().catch(() => {
      const s = stateRef.current;
      if (s.phase !== 'break') return;
      if (s.beat === 'ad') continueMatch();
      else dispatch({ type: 'OFFER', signed: false });
    });
  }, [between, adBreak, offerOpen, continueMatch]);

  // The ad for this break, picked here so the keyboard's Continue waits for
  // the same ad the button does.
  const adMoment = adBreak ? tableMoment(state) : null;
  const ad = useMemo(() => (adMoment && between ? between.pickAdFor({ moment: adMoment, seed: `${state.seed}:${state.log.length}` }) : null), [adMoment, between, state.seed, state.log.length]);

  const keyHandlers = useMemo(() => {
    if (paused) return { onEscape: resume };
    switch (state.phase) {
      case 'break':
        // No Continue until the ad is in: a key before the chunk lands would
        // skip the ad (TS6, October 17, 2026).
        return state.beat === 'ad' ? { onPrimary: ad ? continueMatch : undefined, onEscape: attract } : {};
      case 'turn':
        return { onPrimary: humanActive ? roll : undefined, onPress: humanActive ? roll : undefined, onEscape: pause };
      case 'decision':
        return { onBank: humanActive ? bank : undefined, onPress: humanActive ? press : undefined, onEscape: pause };
      case 'roundOver':
        return { onPrimary: next, onEscape: pause };
      case 'matchOver':
        return { onPrimary: rematch, onEscape: leave };
      default:
        return {};
    }
  }, [paused, state.phase, state.beat, humanActive, roll, bank, press, next, rematch, attract, leave, pause, resume, continueMatch, ad]);
  // Off while the phone menu is open as a plain menu, so Space cannot start
  // a match behind it; a paused match already maps only Escape.
  useGameKeys(keyHandlers, playing && !menuOpen);
  // A controller, over the same moves; its d-pad reaches the menus either way.
  useGamepad(keyHandlers, playing && !menuOpen);

  // Progress: one tick per seat-turn, a marker at every round boundary.
  const totalTurns = state.roundsPerSeat * 2;
  const progress = state.suddenDeath ? 1 : Math.min(1, state.log.length / totalTurns);

  const sidebar = (
    <TableSidebar
      state={state}
      feed={feed}
      playing={playing}
      width={SIDEBAR_WIDTH}
      isMobile={isMobile}
      embedded={isMobile}
      onPause={canPause ? pause : undefined}
      ask={tabAsk}
    />
  );

  let stage: React.ReactNode;
  if (!playing) {
    stage = <AttractScreen highScore={state.highScore} wallet={state.wallet} onStart={startMatch} onSettings={openSettings} onRules={openRules} links={startLinks} />;
  } else if (adBreak) {
    const moment = adMoment;
    const human = state.seats.findIndex((s) => !s.isHouse) as 0 | 1;
    // Empty for the moment its chunk takes, if a match ever ends before it arrives.
    stage = between && ad && moment && <between.AdBreak ad={ad} moment={moment} figures={{ score: state.seats[human].score, opponent: state.seats[human === 0 ? 1 : 0].score, wallet: state.wallet }} mascot={mascot} line={mascot ? talkFor(mascot, moment, state.seed, state.log.length) : undefined} onContinue={continueMatch} />;
  } else if (state.phase === 'matchOver' && state.winner !== null && state.winner !== 'tie') {
    stage = (
      <MatchOverCard
        seats={state.seats}
        winner={state.winner}
        highScore={state.highScore}
        wallet={state.wallet}
        deposit={depositFor(state, state.winner)}
        note={state.contract ? 'Contract on file.' : undefined}
        onNewMatch={rematch}
        onAttract={leave}
        labels={onDone ? { again: 'Play again', leave: 'Done' } : undefined}
      />
    );
  } else {
    stage = (
      <TableMachine
        state={state}
        animate={animationsEnabled}
        small={isMobile}
        humanActive={humanActive}
        nudgeKey={nudgeKey}
        onRoll={roll}
        onBank={bank}
        onPress={press}
        onNext={next}
        onSettled={onSettled}
        onDiceTap={diceTap}
      />
    );
  }
  const machineStage = playing && !adBreak && !(state.phase === 'matchOver' && state.winner !== null && state.winner !== 'tie');
  // The desktop machine fits the stage's height; the phone fits by construction.
  const fit = useFitZoom(!isMobile && machineStage);
  const fitted = fit.zoom > FIT_ZOOM_FLOOR;

  return (
    <CabinetFrame
      phone={isMobile}
      stageRef={fit.stageRef}
      align={machineStage || adBreak || !playing ? 'top' : 'centre'}
      scroll={adBreak || !playing || (machineStage && !(fitted && !isMobile))}
      strip={playing && state.phase !== 'matchOver' && !adBreak && (
        <Box sx={{ position: 'relative', zIndex: 200, flexShrink: 0 }}>
          <Box sx={{ height: 3, bgcolor: 'rgba(255,255,255,0.08)', position: 'relative' }}>
            <Box
              sx={{ position: 'absolute', left: 0, top: 0, height: '100%', transition: 'width 0.3s ease' }}
              style={{
                width: `${progress * 100}%`,
                backgroundColor: state.suddenDeath ? tokens.colors.warning : tokens.colors.primary,
              }}
            />
            {Array.from({ length: state.roundsPerSeat - 1 }).map((_, i) => (
              <Box
                key={i}
                sx={{
                  position: 'absolute',
                  top: 0,
                  width: 2,
                  height: 8,
                  bgcolor: 'rgba(255,255,255,0.3)',
                  transform: 'translateX(-1px)',
                  borderRadius: '0 0 1px 1px',
                }}
                style={{ left: `${((i + 1) / state.roundsPerSeat) * 100}%` }}
              />
            ))}
          </Box>
        </Box>
      )}
      // Mobile: the last line of history during play, the menu's contents
      // named on the front.
      bar={(
        <HistoryLine
          label={canPause ? 'Pause' : 'Menu'}
          text={playing ? feed[0]?.text ?? 'No rolls yet' : 'Rules and options'}
          empty={playing ? !feed[0] : false}
          detail={playing
            ? `${state.seats[0].name} ${state.seats[0].score} · ${state.seats[1].name} ${state.seats[1].score}`
            : [state.wallet > 0 ? `Wallet ${state.wallet}` : '', state.highScore > 0 ? `Session best ${state.highScore}` : ''].filter(Boolean).join(' · ') || 'Nothing is saved past this tab'}
          onClick={openMenu}
        />
      )}
      // The sidebar beside the machine, or on a phone the pause menu behind
      // the bar's button (pause during a match, menu otherwise).
      panel={isMobile ? (
        <PhoneMenu paused={paused} menuOpen={menuOpen} onClose={resume} onQuit={leave}>
          {sidebar}
        </PhoneMenu>
      ) : (
        sidebar
      )}
      over={(
        <>
          <TablePauseDialog open={paused && !isMobile} onResume={resume} onQuit={leave} />
          <SettingsDialog open={settingsOpen && !playing} onClose={() => setSettingsOpen(false)} />
          {between && <between.SoulOfferDialog open={offerOpen} mascot={mascot} line={mascot ? talkFor(mascot, 'soul', state.seed, 0) : undefined} onSign={() => answerOffer(true)} onDecline={() => answerOffer(false)} />}
        </>
      )}
    >
      {/* The machine fills the stage from the top, zoomed to its height on a
          desktop; the other states sit inside the same box. */}
      {machineStage && !isMobile ? (
        <Box ref={fit.contentRef} sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }} style={{ zoom: fit.zoom }}>
          {stage}
        </Box>
      ) : stage}
    </CabinetFrame>
  );
}
