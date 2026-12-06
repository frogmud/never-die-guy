import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  about,
  company,
  heroImage,
  promotion,
  services,
  updates,
} from '../src/site/content.ts';
import { siteMap, pagesByPath } from '../src/site/siteMap.ts';
import type { ImageSlotSpec } from '../src/site/ImageSlot.tsx';

/**
 * Guards for the HERO CORP corporate site.
 *
 * The editorial boundaries on this surface are easy to state and easy to break
 * by accident once a dozen thin pages exist, so they are checked here rather
 * than trusted to review. These are content rules, not rendering tests.
 */

/**
 * Every block on a page, wherever it is placed.
 *
 * A page holds blocks in three fields now: the main list, the `intro` beside
 * the header, and the `aside` in the split column. Every guard below walks
 * pages through here, so content cannot dodge a rule by moving column.
 */
function pageBlocks(page: (typeof siteMap)[number]['pages'][number]) {
  return [...(page.intro ?? []), ...(page.aside ? [page.aside] : []), ...page.blocks];
}

/** Every string a visitor can read, excluding ids and aspect ratios. */
function visibleProse(): string[] {
  const out: string[] = [
    company.name,
    company.tagline,
    company.heroIntro,
    company.ownership,
    about.heading,
    ...about.paragraphs,
    promotion.eyebrow,
    promotion.title,
    promotion.body,
  ];

  for (const detail of promotion.details) out.push(detail.label, detail.value);
  for (const service of services) out.push(service.title, service.body);
  for (const update of updates) out.push(update.category, update.title, update.body);

  const slots: ImageSlotSpec[] = [
    heroImage,
    about.image,
    promotion.image,
    ...services.map((s) => s.image),
  ];

  for (const section of siteMap) {
    out.push(section.label, section.summary);
    for (const page of section.pages) {
      out.push(page.title, page.lead);
      for (const block of pageBlocks(page)) {
        switch (block.kind) {
          case 'paragraph':
          case 'heading':
          case 'note':
            out.push(block.text);
            break;
          case 'list':
            out.push(...block.items);
            break;
          case 'cards':
            for (const item of block.items) {
              out.push(item.title, item.body);
              if (item.image) slots.push(item.image);
            }
            break;
          // The year is deliberately excluded: it is the one place on this
          // surface a figure is allowed, and it has its own test below. The
          // prose around it is held to the same rule as everything else.
          case 'timeline':
            for (const entry of block.entries) out.push(entry.title, entry.body);
            break;
          case 'image':
            slots.push(block.spec);
            break;
          case 'imageRow':
            slots.push(...block.specs);
            break;
        }
      }
    }
  }

  for (const slot of slots) {
    out.push(slot.label);
    if (slot.note) out.push(slot.note);
  }

  return out;
}

/** Every image slot declared anywhere on the surface. */
function allSlots(): ImageSlotSpec[] {
  const slots: ImageSlotSpec[] = [
    heroImage,
    about.image,
    promotion.image,
    ...services.map((s) => s.image),
  ];
  for (const section of siteMap) {
    for (const page of section.pages) {
      for (const block of pageBlocks(page)) {
        if (block.kind === 'image') slots.push(block.spec);
        if (block.kind === 'imageRow') slots.push(...block.specs);
        if (block.kind === 'cards') for (const item of block.items) if (item.image) slots.push(item.image);
      }
    }
  }
  return slots;
}

test('the company never acknowledges the comic or the real product', () => {
  // The company does not know it is in a comic. It also cannot advertise the
  // real project's reader, issues, creator, or print shop.
  const forbidden = [
    'comic',
    'issue #',
    'graphic novel',
    'print shop',
    'creator',
    'wiki',
    'read comic',
    'never die guy dice game is available', // no purchase claim for the placement
  ];
  for (const text of visibleProse()) {
    const lower = text.toLowerCase();
    for (const term of forbidden) {
      assert.ok(!lower.includes(term), `visible copy must not mention "${term}": ${text}`);
    }
  }
});

test('nothing on the surface transacts or collects visitor details', () => {
  // No checkout, no ticketing, no application, no share purchase, no form.
  // Where a real corporate site puts one of these, this one explains that the
  // thing is handled internally.
  const forbidden = [
    'add to cart',
    'checkout',
    'buy now',
    'buy tickets',
    'subscribe',
    'sign up',
    'apply now',
    'submit your',
    'enter your',
    'email address',
    'purchase shares',
    'invest now',
  ];
  for (const text of visibleProse()) {
    const lower = text.toLowerCase();
    for (const term of forbidden) {
      assert.ok(!lower.includes(term), `visible copy must not offer "${term}": ${text}`);
    }
  }
});

test('the interactive panels cannot reach the network', () => {
  /*
    The enquiry form, the map, and the schedule are pictures of working
    controls. That is only true while nothing in them can send or fetch: the
    moment one does, the site collects a visitor's details for a company that
    does not exist, or resolves a real address.

    Checked against the source rather than by rendering, because the failure
    this guards against is a line someone adds later, not a rendered string.
  */
  const source = readFileSync(
    new URL('../src/site/interactive.tsx', import.meta.url),
    'utf8'
  );
  const forbidden = [
    'fetch(',
    'XMLHttpRequest',
    'sendBeacon',
    'axios',
    // The attribute form only. `action={...}` is the ListItemRow prop that
    // renders a row's trailing value, which is not a submission target.
    'action="',
    'formAction',
    'mailto:',
    'http://',
    'https://',
    'localStorage',
    'sessionStorage',
    'document.cookie',
  ];
  for (const term of forbidden) {
    assert.ok(
      !source.includes(term),
      `interactive.tsx must not contain "${term}": the panels must not post, fetch, or persist`
    );
  }
});

test('no figures are invented anywhere in the copy', () => {
  // A number printed here would read as a new canonical fact about the world,
  // and in the investor section as a real financial claim. Aspect ratios and
  // slot ids are excluded; they are not prose.
  for (const text of visibleProse()) {
    assert.ok(!/\d/.test(text), `visible copy must not contain figures: ${text}`);
  }
});

test('timeline years are the only figures, and they run forward', () => {
  /*
    The history timeline is the one block allowed a number. Keeping the rule
    narrow is what stops it becoming a hole: a year is four digits and nothing
    else, it appears only in the `year` field, and the entries are in order, so
    the page cannot quietly acquire a headcount or a revenue line by being
    filed under history.
  */
  for (const section of siteMap) {
    for (const page of section.pages) {
      for (const block of pageBlocks(page)) {
        if (block.kind !== 'timeline') continue;
        const years = block.entries.map((entry) => entry.year);
        for (const year of years) {
          assert.match(year, /^\d{4}$/, `timeline year must be four digits: ${year}`);
        }
        const ascending = years.every(
          (year, i) => i === 0 || Number(years[i - 1]) < Number(year)
        );
        assert.ok(ascending, `timeline must run forward on ${page.path}: ${years.join(', ')}`);
      }
    }
  }
});

test('no em dashes in new prose', () => {
  for (const text of visibleProse()) {
    assert.ok(!text.includes('—'), `em dash in: ${text}`);
  }
});

test('page paths are unique, well formed, and reachable from the site map', () => {
  const seen = new Set<string>();
  let count = 0;
  for (const section of siteMap) {
    assert.ok(section.pages.length > 0, `section "${section.id}" has no pages`);
    for (const page of section.pages) {
      count += 1;
      assert.ok(!seen.has(page.path), `duplicate page path: ${page.path}`);
      seen.add(page.path);
      assert.match(page.path, /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/, page.path);
      assert.equal(pagesByPath.get(page.path), page, `lookup miss for ${page.path}`);
    }
  }
  assert.equal(pagesByPath.size, count, 'flat lookup lost a page');
});

test('image slot ids are unique and every slot declares a ratio', () => {
  const seen = new Set<string>();
  for (const slot of allSlots()) {
    assert.ok(!seen.has(slot.id), `duplicate image slot id: ${slot.id}`);
    seen.add(slot.id);
    assert.match(slot.ratio, /^\d+ \/ \d+$/, `slot "${slot.id}" needs a ratio like "16 / 9"`);
    assert.ok(slot.label.length > 0, `slot "${slot.id}" needs a label`);
  }
});
