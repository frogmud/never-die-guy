/**
 * Help's Bank or Press paragraph opens with the dice table's Rules card, word
 * for word (September 30, 2026), so a change to the card that skips Help
 * fails here instead of leaving the two saying different things. The battle's
 * paragraph was held the same way until its section left Help on December 5,
 * 2026.
 *
 * NEVER DIE GUY
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The engine's source, not its build: CI runs the web tests before the engine is built.
import { TABLE_RULES } from '../../../../../packages/ai-engine/src/games/ceelo/table.ts';

const help = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'HelpCenter.tsx'), 'utf8');

test('Help opens Bank or Press with the Rules card\'s first line', () => {
  assert.ok(help.includes(TABLE_RULES[0]), 'the table\'s Bank or press section no longer opens with TABLE_RULES[0]');
});

test('Help says nothing of the battle', () => {
  assert.doesNotMatch(help, /battle|B's Hits|coupon/i, 'Help names the battle, its shop or a coupon again');
});
