// ---------------------------------------------------------------------------
// What the page keeps between visits: the settings, and nothing else. No
// progress, no score, nothing of a run. One record under one name; where the
// page is not given a place to keep it, the settings last until the page is
// closed. The save slots are the handheld file's alone (`G.slots`, which its
// main file sets and nothing here does), so the page has none to keep: no
// run kept at a stage door, no banked bills, and no records board, which is
// that file's too and reads its lines from the slots.
// ---------------------------------------------------------------------------
const KEEP = 'k-crew-through-jc.settings';
// The gore is on as the page comes, by the creator's word of December 6, 2026
// (the game is better with it), as the handheld file comes since December 5
// (handheld/main.lua). The rules still open with it off (G, in 50-game.js, and
// the Lua beside it): this is the page's own, set before the kept settings
// are read, so a player who turned it off finds it off.
G.gore = true;
try { settingsIn(JSON.parse(window.localStorage.getItem(KEEP))); } catch (e) { /* nowhere to keep it, or nothing kept yet */ }
G.onSettings = () => {
  try { window.localStorage.setItem(KEEP, JSON.stringify(settingsOut())); } catch (e) { /* nowhere to keep it */ }
};
