/**
 * The type ramp is written three times: `tokens.type`, and by hand as `--type-*`
 * in this app's `type-tokens.css` and in BONES'. This holds the two hand copies
 * to the tokens, on a desk and on a phone, so a size changed in one place cannot
 * leave another behind. Pure: it reads the files and the tokens' source.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { type } from '../../../../packages/tokens/src/index.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const SHEETS = {
  web: path.join(here, 'type-tokens.css'),
  bones: path.join(here, '../../../bones/src/styles/type-tokens.css'),
};

/** The custom property that carries each role. */
const NAMES: Record<string, keyof typeof type> = {
  'page-title': 'pageTitle',
  'article-title': 'articleTitle',
  h2: 'sectionTitle',
  h3: 'subheading',
  intro: 'intro',
  body1: 'body1',
  body2: 'body2',
  control: 'control',
  label: 'label',
  stat: 'stat',
  quote: 'quote',
};

type Font = { weight: number; size: number; leading: number };

function fonts(css: string): Map<string, Font> {
  const found = new Map<string, Font>();
  for (const m of css.matchAll(/--type-([a-z0-9-]+):\s*(\d+)\s+([\d.]+)rem\/([\d.]+)\s/g)) {
    const size = Number(m[3]) * 16;
    found.set(m[1], { weight: Number(m[2]), size, leading: size * Number(m[4]) });
  }
  return found;
}

function read(file: string): { desk: Map<string, Font>; phone: Map<string, Font> } {
  const css = fs.readFileSync(file, 'utf8');
  const at = css.indexOf('@media (max-width: 600px)');
  assert.ok(at > 0, `${file} has its phone block`);
  return { desk: fonts(css.slice(0, at)), phone: fonts(css.slice(at)) };
}

const close = (a: number, b: number) => Math.abs(a - b) < 0.02;

for (const [app, file] of Object.entries(SHEETS)) {
  test(`${app}: every --type-* role is the tokens' on a desk and on a phone`, () => {
    const { desk, phone } = read(file);
    const wrong: string[] = [];
    for (const [name, key] of Object.entries(NAMES)) {
      const role = type[key];
      const d = desk.get(name);
      if (!d) {
        wrong.push(`--type-${name} is missing`);
        continue;
      }
      if (d.weight !== role.weight || !close(d.size, role.size[0]) || !close(d.leading, role.leading[0])) {
        wrong.push(`--type-${name} on a desk is ${d.weight} ${d.size}/${d.leading.toFixed(2)}, the tokens say ${role.weight} ${role.size[0]}/${role.leading[0]}`);
      }
      const p = phone.get(name) ?? d;
      if (p.weight !== role.weight || !close(p.size, role.size[1]) || !close(p.leading, role.leading[1])) {
        wrong.push(`--type-${name} on a phone is ${p.weight} ${p.size}/${p.leading.toFixed(2)}, the tokens say ${role.weight} ${role.size[1]}/${role.leading[1]}`);
      }
    }
    assert.deepEqual(wrong, []);
  });
}
