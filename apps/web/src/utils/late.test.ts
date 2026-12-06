import test from 'node:test';
import assert from 'node:assert/strict';

import { late, whenIdle } from './late';

test('a late piece imports once, however many ask for it', async () => {
  let imports = 0;
  const piece = late(async () => { imports += 1; return { value: 7 }; });
  const [a, b] = await Promise.all([piece.load(), piece.load()]);
  assert.equal(imports, 1);
  assert.equal(a, b);
  assert.equal((await piece.load()).value, 7);
  assert.equal(imports, 1);
});

test('a failed import is tried again on the next load, and then holds', async () => {
  let imports = 0;
  const piece = late(async () => {
    imports += 1;
    if (imports === 1) throw new Error('offline');
    return { value: 'in' };
  });
  await assert.rejects(piece.load(), /offline/);
  assert.equal((await piece.load()).value, 'in');
  await piece.load();
  assert.equal(imports, 2);
});

test('the idle moment falls back to a short timeout where there is no idle callback', async () => {
  const saved = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { setTimeout };
  try {
    const ran = await new Promise<boolean>((resolve) => {
      whenIdle(() => resolve(true));
      setTimeout(() => resolve(false), 1000);
    });
    assert.equal(ran, true);
  } finally {
    (globalThis as { window?: unknown }).window = saved;
  }
});
