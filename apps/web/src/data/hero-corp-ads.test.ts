import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { AD_MOMENTS, HERO_CORP_ADS, SOUL_OFFER, figuresLine, pickAdFor, pickHeroCorpAd, type AdMoment } from './hero-corp-ads';

const ids = new Set(HERO_CORP_ADS.map((ad) => ad.id));
const moments = Object.keys(AD_MOMENTS) as AdMoment[];
const ALL = HERO_CORP_ADS;

test('every moment names ads that exist, and every moment has one', () => {
  for (const moment of moments) {
    assert.ok(AD_MOMENTS[moment].length > 0, moment);
    for (const id of AD_MOMENTS[moment]) assert.ok(ids.has(id), `${moment}: ${id}`);
  }
});

test('the pick is by seed within the moment, the same every time, and never empty', () => {
  for (const moment of moments) {
    const a = pickAdFor({ moment, seed: 'table-1:4' });
    assert.deepEqual(a, pickAdFor({ moment, seed: 'table-1:4' }));
    assert.ok(AD_MOMENTS[moment].includes(a.id), `${moment} picked ${a.id}`);
  }
  assert.ok(pickHeroCorpAd('anything'));
});

test('the moments are the dice table\'s six, and the copy keeps the rules', () => {
  // A phase closing and the shop coming up were the battle's to ask for, and went with it (December 5, 2026).
  assert.deepEqual(moments, ['bust', 'soul', 'press', 'win', 'loss', 'rematch']);
  const text = JSON.stringify([HERO_CORP_ADS, SOUL_OFFER]);
  assert.ok(!/\u2014|Boo G|WE BUY SOULS|Clausen/.test(text), 'no em dashes, no name, no seed spent');
});

test('no ad carries a coupon, names the shop or speaks for it', () => {
  // A coupon was bills off at B's Hits, the battle's store. The store's own ads and its counter sheet left with it.
  for (const ad of [...HERO_CORP_ADS, SOUL_OFFER]) {
    assert.ok(!('coupon' in ad), `${ad.id} carries a coupon`);
    assert.ok(!/B's Hits|coupon/i.test(JSON.stringify(ad)), `${ad.id} names the shop or a coupon`);
  }
  const card = readFileSync(join(import.meta.dirname, '../components/HeroCorpAdCard.tsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/coupon|counter/i.test(card), 'the card still draws a coupon or the counter ad');
});

test('the figures line carries the numbers it is given and nothing else', () => {
  assert.equal(figuresLine('rematch', {}), '');
  assert.equal(figuresLine('win', { score: 21, opponent: 17, wallet: 21 }), 'Match closed at 21 to 17. Purse 21. Figures are final and not a bonus.');
  assert.equal(figuresLine('loss', { score: 3, opponent: 5, wallet: 0 }), 'Match closed at 3 to 5. Purse 0. Figures are final. Recovery is available.');
  assert.match(figuresLine('soul', { souls: 2 }), /Souls on file: 2\./);
});

// The ads as printed pieces (November 19, 2026): what each look needs to be drawn.

test('every ad has an id of its own', () => {
  assert.equal(new Set(ALL.map((ad) => ad.id)).size, ALL.length);
});

test('the pieces: a bill with its venue, the company\'s posters, one billboard', () => {
  const bills = ALL.filter((ad) => ad.look === 'bill');
  assert.deepEqual(bills.map((ad) => [ad.id, ad.product, ad.headline, ad.venue]), [['thursday-show', 'The Dying Saucer', 'THURSDAY NIGHT FIGHT', 'Point Pleasant. On the pier.']]);
  // The poster is the company's own paper: its recruiting line, and each department's piece after it, never another advertiser's.
  assert.deepEqual(ALL.filter((ad) => ad.look === 'poster').map((ad) => [ad.id, ad.headline]), [['recovery-plan', 'Come back to work'], ['casket-service', 'Some things we hold for you'], ['liability', 'Property damage handled'], ['payroll', 'Your hours are being counted'], ['orientation', 'JOIN HERO CORP'], ['repairs', 'We can fix that'], ['dispatch', 'Always somewhere to be'], ['merch', 'Wear the skull'], ['claims', 'File with confidence'], ['wellness', 'Rest is part of the job'], ['anchors', 'Leave something behind'], ['executive', 'Thank you for your continued service']]);
  // The dice game's own ad is the one billboard.
  assert.deepEqual(ALL.filter((ad) => ad.look === 'billboard').map((ad) => [ad.id, ad.product, ad.headline]), [['dice-game', 'Never Die Guy: the dice game', 'Throw bones. Feed the myth.']]);
  // The black stock is a poster's, and the executive level's alone: every department is on the company's white.
  assert.deepEqual(ALL.filter((ad) => ad.stock).map((ad) => [ad.id, ad.look, ad.stock]), [['executive', 'poster', 'black']]);
  // Every one of the company's ads is a printed piece now: no notice is left.
  assert.deepEqual(HERO_CORP_ADS.filter((ad) => !ad.look).map((ad) => ad.id), []);
  // A venue is a bill's line; no other look draws it.
  for (const ad of ALL) if (ad.venue) assert.equal(ad.look, 'bill', `${ad.id} has a venue and is not a bill`);
});

test('no picture is looked up by the card, the break, the table or the settings page', () => {
  // A picture is handed to the card, never found by it: the pictures are the wiki's, which production and the
  // download do not carry. No machine hands one today.
  const read = (file: string) => readFileSync(join(import.meta.dirname, '..', file), 'utf8');
  for (const file of ['components/HeroCorpAdCard.tsx', 'screens/table/AdBreak.tsx', 'screens/table/TableScreen.tsx', 'screens/settings/SettingsIndex.tsx', 'data/hero-corp-ads.ts']) {
    assert.ok(!read(file).includes('/assets/wiki/'), `${file} names a wiki picture`);
  }
});
