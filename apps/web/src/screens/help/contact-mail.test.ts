import test from 'node:test';
import assert from 'node:assert/strict';

import { CONTACT, DEFAULT_SUBJECT, contactMailto, wellFormed } from './contact-mail.ts';

const draft = (fields: Partial<Parameters<typeof contactMailto>[0]>) => ({ name: '', subject: '', message: '', ...fields });

/** The subject and body the mail client will read, decoded the way it will. */
const read = (link: string) => {
  const url = new URL(link);
  return { protocol: url.protocol, to: url.pathname, subject: url.searchParams.get('subject'), body: url.searchParams.get('body'), keys: [...url.searchParams.keys()] };
};

test('the link is exactly the one the form built before the builder moved', () => {
  assert.equal(
    contactMailto(draft({ message: 'The reader froze on spread 12.' })),
    'mailto:kevin@neverdieguy.com?subject=Never%20Die%20Guy&body=The%20reader%20froze%20on%20spread%2012.',
  );
  assert.equal(
    contactMailto(draft({ name: 'Ada', subject: 'Two lines', message: 'First line\nSecond line' })),
    'mailto:kevin@neverdieguy.com?subject=Two%20lines&body=First%20line%0ASecond%20line%0A%0AAda',
  );
  assert.equal(
    contactMailto(draft({ name: 'Ada', subject: 'Keith & Kevin "the swap"', message: `It's "stuck" & won't move` })),
    `mailto:kevin@neverdieguy.com?subject=Keith%20%26%20Kevin%20%22the%20swap%22&body=It's%20%22stuck%22%20%26%20won't%20move%0A%0AAda`,
  );
});

test('an empty or blank subject falls back to the name of the site, a given one is trimmed', () => {
  assert.equal(DEFAULT_SUBJECT, 'Never Die Guy');
  assert.equal(read(contactMailto(draft({ message: 'Hi' }))).subject, 'Never Die Guy');
  assert.equal(read(contactMailto(draft({ subject: ' \n\t ', message: 'Hi' }))).subject, 'Never Die Guy');
  assert.equal(read(contactMailto(draft({ subject: '  A match  ', message: 'Hi' }))).subject, 'A match');
});

test('the message comes first and the name signs it after a blank line, both trimmed', () => {
  assert.equal(read(contactMailto(draft({ message: '  Hello  ' }))).body, 'Hello');
  assert.equal(read(contactMailto(draft({ name: '  Ada  ', message: '  Hello  ' }))).body, 'Hello\n\nAda');
  assert.equal(read(contactMailto(draft({ name: '   ', message: 'Hello' }))).body, 'Hello');
});

test('it goes to the one address, with a subject and a body and nothing else', () => {
  const parts = read(contactMailto(draft({ name: 'Ada', subject: 'A page', message: 'Hello' })));
  assert.equal(parts.protocol, 'mailto:');
  assert.equal(parts.to, CONTACT);
  assert.equal(CONTACT, 'kevin@neverdieguy.com');
  assert.deepEqual(parts.keys, ['subject', 'body']);
});

test('line breaks are encoded and survive the trip, inside the message and between it and the name', () => {
  const link = contactMailto(draft({ name: 'Ada', subject: 'Steps', message: 'One\nTwo\r\nThree\n\n\nFour' }));
  assert.match(link, /&body=One%0ATwo%0D%0AThree%0A%0A%0AFour%0A%0AAda$/);
  assert.doesNotMatch(link, /[\r\n]/);
  assert.equal(read(link).body, 'One\nTwo\r\nThree\n\n\nFour\n\nAda');
  // A line break in the subject cannot start a header of its own.
  assert.equal(read(contactMailto(draft({ subject: 'One\nBcc: someone@example.com', message: 'Hi' }))).subject, 'One\nBcc: someone@example.com');
});

test('quotes, ampersands and the other characters a link reads as syntax stay text', () => {
  const text = `"Quoted" and 'single' & more? #3 a=b 100% +1 <tag> / \\ ; , :`;
  const link = contactMailto(draft({ name: 'Keith & Kevin', subject: text, message: text }));
  // One query, two fields, no fragment: nothing in the text ended a field or the link.
  assert.equal(link.split('?').length, 2);
  assert.equal(link.split('&').length, 2);
  assert.ok(!link.includes('#'));
  assert.ok(!link.includes('"'));
  assert.ok(!link.includes('+'), 'a plus sign would read as a space to some clients');
  assert.match(link, /%22Quoted%22/);
  assert.match(link, /%20%26%20more%3F%20%233%20a%3Db%20100%25%20%2B1/);
  const parts = read(link);
  assert.equal(parts.subject, text);
  assert.equal(parts.body, `${text}\n\nKeith & Kevin`);
});

test('non-ASCII characters are sent as UTF-8 and the link itself stays ASCII', () => {
  const link = contactMailto(draft({ name: 'Zoë Ångström', subject: 'Straße “zwei”', message: 'Café, naïve, 日本語, ½, Never Die Guy’s' }));
  assert.match(link, /^[\x21-\x7e]+$/);
  assert.match(link, /subject=Stra%C3%9Fe%20%E2%80%9Czwei%E2%80%9D&/);
  assert.match(link, /Caf%C3%A9%2C%20na%C3%AFve%2C%20%E6%97%A5%E6%9C%AC%E8%AA%9E/);
  const parts = read(link);
  assert.equal(parts.subject, 'Straße “zwei”');
  assert.equal(parts.body, 'Café, naïve, 日本語, ½, Never Die Guy’s\n\nZoë Ångström');
});

test('a long message is sent whole, never cut', () => {
  const message = Array.from({ length: 400 }, (_, i) => `Line ${i + 1}: the reader turned a page & it went blank.`).join('\n');
  const link = contactMailto(draft({ name: 'Ada', subject: 'Long', message }));
  assert.ok(link.length > 20000, `${link.length}`);
  assert.equal(read(link).body, `${message}\n\nAda`);
});

test('half of an emoji no longer stops the link: it reads as the replacement character', () => {
  const high = '\uD83D'; // the first half of U+1F600, a grinning face
  const low = '\uDE00'; // the second half
  // What the form did before: encodeURIComponent refused the text, so the button did nothing.
  assert.throws(() => encodeURIComponent(`Stuck ${high} here`), URIError);
  const link = contactMailto(draft({ name: `Ada ${low}`, subject: `A ${high} page`, message: `Stuck ${high} here, and ${low} there` }));
  assert.match(link, /^[\x21-\x7e]+$/);
  assert.match(link, /subject=A%20%EF%BF%BD%20page&/);
  const parts = read(link);
  assert.equal(parts.subject, 'A \uFFFD page');
  assert.equal(parts.body, 'Stuck \uFFFD here, and \uFFFD there\n\nAda \uFFFD');
  // A subject that is only half an emoji is not blank: it is sent as the one character.
  assert.equal(read(contactMailto(draft({ subject: high, message: 'Hi' }))).subject, '\uFFFD');
});

test('a whole emoji, and every other well-formed text, is sent as it was', () => {
  assert.equal(
    contactMailto(draft({ subject: 'Dice \u{1F3B2}', message: 'Rolled \u{1F600} twice \u{1F600}\u{1F600}' })),
    'mailto:kevin@neverdieguy.com?subject=Dice%20%F0%9F%8E%B2&body=Rolled%20%F0%9F%98%80%20twice%20%F0%9F%98%80%F0%9F%98%80',
  );
  for (const text of ['', 'plain', 'Café 日本語', '\u{1F600}', '\u{1F469}\u200D\u{1F469}\u200D\u{1F467} family', 'a\uFFFDb']) assert.equal(wellFormed(text), text);
});

test('the rule is toWellFormed, written out for browsers that lack it', () => {
  // Node has the method; older Safari and Chrome, which the build still serves, do not.
  const standard = (text: string) => (text as string & { toWellFormed(): string }).toWellFormed();
  const high = '\uD83D';
  const low = '\uDE00';
  const cases = [
    high, low, high + low, low + high, high + high + low, high + low + low, low + low, high + high,
    `${high}start`, `end${high}`, `${low}start`, `end${low}`, `a${high}b${low}c${high}${low}d`,
    'no surrogates at all', '\u{1F600} whole \u{1F3B2} pairs', '',
  ];
  for (const text of cases) assert.equal(wellFormed(text), standard(text), JSON.stringify(text));
});
