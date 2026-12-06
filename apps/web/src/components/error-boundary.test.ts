/**
 * The error boundary with something thrown that is not an Error (November
 * 21, 2026 review, S1). React hands the boundary whatever was thrown, and a
 * component that throws a string, or `undefined` from a rejected promise's
 * reason, reached `error.message` inside componentDidCatch: a second throw
 * inside the boundary's own catch, which React cannot catch again, and the
 * page went blank instead of saying Something went wrong. The real
 * component in jsdom, thrown at with each kind of value, and the message
 * helper on its own.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DESKTOP, installBrowser } from '../test/dom.ts';
import { registerLoaders } from '../test/components.ts';

registerLoaders();
const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { ErrorBoundary, errorMessage } = await import('./ErrorBoundary.tsx');

let root: Root | null = null;
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

function Thrower({ value }: { value: unknown }): null {
  throw value;
}

async function mountThrowing(value: unknown) {
  browser.reset('/wiki', DESKTOP);
  await act(async () => { root?.unmount(); });
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  // React reports a caught render error on the console; that is the boundary working, not a failure.
  const error = console.error;
  console.error = () => {};
  try {
    await act(async () => { r.render(h(ErrorBoundary, { resetKey: '/wiki', children: h(Thrower, { value }) })); });
  } finally { console.error = error; }
}

test('a thrown string, undefined, null, a number and a plain object each reach Something went wrong', async () => {
  for (const value of ['a string, thrown', undefined, null, 7, { code: 'E_PLAIN' }, new Error('an Error')]) {
    await mountThrowing(value);
    assert.match(document.body.textContent ?? '', /Something went wrong/, `thrown: ${String(value)}`);
    assert.ok(document.querySelector('button'), 'with its buttons');
    assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
  }
});

test('the message helper reads an Error, a string, or anything else, and never throws', () => {
  assert.equal(errorMessage(new Error('an Error')), 'an Error');
  assert.equal(errorMessage('a string'), 'a string');
  assert.equal(errorMessage(undefined), 'undefined');
  assert.equal(errorMessage(null), 'null');
  assert.equal(errorMessage(7), '7');
  assert.equal(errorMessage({ toString() { throw new Error('no words'); } }), '');
});
