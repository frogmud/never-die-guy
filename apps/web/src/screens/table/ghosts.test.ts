import test from 'node:test';
import assert from 'node:assert/strict';

import { ghosts } from './ghosts';

test('every die on every roll gets three ghost faces, none the landed value, no two alike', () => {
  for (let rollKey = 0; rollKey <= 5000; rollKey++) {
    for (let index = 0; index < 3; index++) {
      for (let value = 1; value <= 6; value++) {
        const faces = ghosts(value, index, rollKey);
        assert.equal(faces.length, 3, `${rollKey} ${index} ${value}`);
        assert.ok(faces.every((f) => f >= 1 && f <= 6 && f !== value), `${rollKey} ${index} ${value}: ${faces}`);
        assert.equal(new Set(faces).size, 3, `${rollKey} ${index} ${value}: ${faces}`);
      }
    }
  }
});

test('the faces for a roll are stable, and the old fixed point is covered', () => {
  assert.deepEqual(ghosts(3, 2, 0), ghosts(3, 2, 0));
  // roll 0, die 2, value 3 started on the old sequence's fixed point.
  assert.equal(ghosts(3, 2, 0).length, 3);
  assert.notDeepEqual(ghosts(3, 2, 0), ghosts(3, 2, 1));
});
