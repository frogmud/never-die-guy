import test from 'node:test';
import assert from 'node:assert/strict';
import { underRoute } from './navItems.ts';

test('a route matches itself and its children, never an address that only begins like it (S4)', () => {
  assert.ok(underRoute('/play', '/play'));
  assert.ok(underRoute('/play/table', '/play'));
  assert.ok(underRoute('/wiki/travelers/stitch-up-girl', '/wiki'));
  assert.ok(!underRoute('/playground', '/play'));
  assert.ok(!underRoute('/readme', '/read'));
  assert.ok(!underRoute('/wikipedia', '/wiki'));
  assert.ok(!underRoute('/settingsx', '/settings'));
  assert.ok(!underRoute('/', '/play'));
});
