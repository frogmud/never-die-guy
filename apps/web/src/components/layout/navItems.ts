import React from 'react';
import MenuBookSharpIcon from '@mui/icons-material/MenuBookSharp';
import CasinoSharpIcon from '@mui/icons-material/CasinoSharp';
import AutoStoriesSharpIcon from '@mui/icons-material/AutoStoriesSharp';
import SaveSharpIcon from '@mui/icons-material/SaveSharp';
import { SAVED_PATH } from '../../data/saved-path';

// Nav item type definitions
export type NavItem = {
  label: string;
  icon?: React.ReactNode;
  iconSrc?: string; // SVG path for custom nav icons
  path?: string;
  children?: NavItem[];
  count?: number;
  isSection?: boolean;
};

// MVP Nav: Core navigation entries (keep minimal)
// One icon family across the whole chrome. The old item-art icons for Play and
// Wiki had no Comic counterpart, so the set is MUI until matching art exists
// for all three.
// No Get entry while the standalone build does not exist; the homepage door
// for it is locked with a coming-soon tooltip, and both return together.
export const navItems: NavItem[] = [
  { label: 'Comic', icon: React.createElement(MenuBookSharpIcon), path: '/read' },
  // One entry for the arcade: the brawler's cabinet, at /play. The dice table is inside it.
  { label: 'Play', icon: React.createElement(CasinoSharpIcon), path: '/play' },
  { label: 'Wiki', icon: React.createElement(AutoStoriesSharpIcon), path: '/wiki' },
];

/**
 * The installed layout's rail (utils/installed.ts): reading, and no game.
 * Saved is a row of its own there, as it is a tab on the phone. /play and
 * /download are not offered and still open by address.
 */
export const readingNavItems: NavItem[] = [
  { label: 'Comic', icon: React.createElement(MenuBookSharpIcon), path: '/read' },
  { label: 'Wiki', icon: React.createElement(AutoStoriesSharpIcon), path: '/wiki' },
  { label: 'Saved', icon: React.createElement(SaveSharpIcon), path: SAVED_PATH },
];

export const DRAWER_WIDTH_COLLAPSED = 58;
export const DRAWER_WIDTH_EXPANDED = 140;
export const HEADER_HEIGHT = 56;

/** The place at the right of the phone's top bar. A page puts one control of its own there (an article's Contents); empty, it balances the menu button. */
export const TOPBAR_ACTION_ID = 'topbar-action';

/**
 * Whether a pathname is a route or under it: `/play` and `/play/table`, never
 * `/playground`. A bare prefix test lit the Play pill and dropped the footer
 * for an unknown address that only began like a route (S4, October 17, 2026).
 */
export function underRoute(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(base.endsWith('/') ? base : `${base}/`);
}
