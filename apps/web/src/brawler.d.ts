/**
 * The brawler, as the site builds it in (screens/play/brawler-plugin.ts): the
 * seam its page runs it through (apps/game-brawler/src/68-host.js, where each
 * part is said in full) and the tables the cabinet's own controls read.
 */
declare module 'virtual:ndg-brawler' {
  export type BrawlerLead = 'ndg' | 'sug' | 'keith';
  export type BrawlerState = 'title' | 'ready' | 'street' | 'pause' | 'receipt';
  /** The game's name for a button. */
  export type BrawlerButton = 'left' | 'right' | 'up' | 'down' | 'a' | 'b' | 's' | 'd' | 'start';

  /** The receipt's figures, the game's own. */
  export interface BrawlerReceipt {
    lead: BrawlerLead;
    name: string;
    cleared: boolean;
    stage: number;
    bills: number;
    knockouts: number;
    frames: number;
    time: string;
    continues: number;
  }

  /** The four settings the game keeps. */
  export interface BrawlerSettings {
    sound: boolean;
    speed: number;
    buttons: number;
    gore: boolean;
  }

  export interface BrawlerHost {
    title?: boolean;
    menu?: boolean;
    lastStage?: number;
    on?(state: BrawlerState, more: { lead: BrawlerLead } | BrawlerReceipt): void;
    sound?(): boolean;
    calm?(): boolean;
    pad?(): boolean;
    onTouch?(): void;
  }

  export interface BrawlerGame {
    state(): BrawlerState;
    lead(): BrawlerLead;
    receipt(): BrawlerReceipt;
    pause(): void;
    resume(): void;
    ready(): void;
    choose(lead: BrawlerLead): boolean;
    button(name: BrawlerButton, down: boolean): void;
    touch(): void;
    settings(): BrawlerSettings;
    /** Whether motion is reduced, as the host last answered. */
    calm(): boolean;
    set(settings: Partial<BrawlerSettings>): void;
    standIn(on: boolean): void;
    stop(): void;
  }

  export interface BrawlerLayout {
    name: string;
    pad: { hit: string; jump: string; special: string; dash: string };
    keys: { hit: string; jump: string; special: string; dash: string };
  }

  export interface Brawler {
    run(screen: HTMLCanvasElement, host?: BrawlerHost): BrawlerGame;
    /** The screen, in the game's own pixels. */
    W: number;
    H: number;
    /** Ready's layout on that screen: the main control, and the foot left empty for a host's two actions. */
    READY: { x: number; y: number; side: number; go: string; btn: { x: number; y: number; w: number; h: number }; rows: { y: number; h: number; gap: number } };
    LEADS: BrawlerLead[];
    HEROES: Record<BrawlerLead, { name: string; role: string[]; move: string }>;
    LAYOUTS: BrawlerLayout[];
    RATE_NAMES: string[];
  }

  /** Runs the game's sources once, the first time it is asked, and hands back the seam and the tables. */
  export function boot(): Brawler;
}
