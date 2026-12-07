import test from "node:test";
import assert from "node:assert/strict";
import { channelDir, compileContent, readSource, readerContent, sources } from "./content.mjs";
import { leadText } from "../../content/wiki/text.mjs";
import fs from "node:fs";
import path from "node:path";
test("review contains only selected drafts, complete issue ranges and stable identities", () => {
  const { articles, spreads } = compileContent({ review: true });
  assert.equal(articles.length, 49);
  // His final pages of December 6, 2026: 143 spreads in eight chapters.
  assert.equal(spreads.length, 143);
  assert.equal(new Set(spreads.map((s) => s.id)).size, 143);
  assert.deepEqual(
    Array.from(
      { length: 8 },
      (_, i) => spreads.filter((s) => s.issue === i + 1).length
    ),
    [30, 25, 16, 13, 9, 24, 11, 15]
  );
  assert.equal(articles.filter((a) => a.category === "travelers").length, 6);
  assert.equal(articles.filter((a) => a.id === "stitch-up-girl").length, 2);
  assert.equal(new Set(articles.map((a) => a.route)).size, 49);
  assert.throws(() => readSource("internal/boo-g.md"));
  assert.equal(
    sources.some((s) => s.includes("internal")),
    false
  );
});
test("release is fail-closed; no drafts or source paths in client content", () => {
  // Each channel ships what its own allowlist names and nothing else. The wiki
  // was promoted on December 6, 2026, so production's is the staging list.
  const allowed = JSON.parse(fs.readFileSync(path.join(channelDir, "release.json"), "utf8")).articles;
  assert.equal(compileContent().articles.length, allowed.length);
  const json = JSON.stringify(compileContent({ review: true }));
  for (const pattern of [
    /\/Users\//,
    /\.md(?:[)#"])/,
    /sept-vol-ref/,
    /reconciliation\//,
    /do-not-publish/,
    /nursery/i,
    /bloodline/i,
  ])
    assert.doesNotMatch(json, pattern);
});

test('chapter seven includes the bridge rescue; chapter eight follows the crater interception and filing', () => {
  const { articles, spreads } = compileContent({ review: true });
  const seven = articles.find(a => a.category === 'issues' && a.issue === 7);
  const eight = articles.find(a => a.category === 'issues' && a.issue === 8);
  const synopsis = a => a.blocks
    .filter(b => b.type === 'paragraph')
    .flatMap(b => b.content)
    .map(n => n.text).join(' ');
  assert.equal(seven.id, 'people-live-everywhere');
  assert.equal(eight.id, 'oy');
  assert.match(synopsis(seven), /span begins to collapse/);
  assert.doesNotMatch(synopsis(seven), /completes the filing|escorts collapse|Stitch.*prepared web/);
  assert.match(synopsis(seven), /NDG braces it/);
  assert.doesNotMatch(synopsis(eight), /holds the damaged span/);
  assert.match(synopsis(eight), /completes the filing/);
  assert.equal(spreads.find(s => s.id === 'v1-095').issue, 7);
  assert.equal(spreads.find(s => s.id === 'v1-096').issue, 8);
  // Since November 11, 2026 the chapter 8 divider is the left page of the
  // chapter's opener, 096; the separate divider slot (v1-108) is retired.
  const eightSpreads = spreads.filter(s => s.issue === 8).sort((a, b) => a.order - b.order);
  assert.deepEqual(eightSpreads.slice(0, 2).map(s => s.id), ['v1-096', 'v1-097']);
  assert.equal(spreads.some(s => s.id === 'v1-108'), false);
  // Issue 8 puts 128.5 between 128 and 129.
  const first = eightSpreads.findIndex(s => s.id === 'v1-100');
  assert.deepEqual(eightSpreads.slice(first, first + 3).map(s => s.id), ['v1-100', 'v1-142', 'v1-102']);
  assert.equal(spreads.some(s => s.id === 'v1-101'), false);
  assert.equal(seven.spoilerScope, 'volume-1-through-issue-7');
  assert.equal(eight.spoilerScope, 'volume-1-through-issue-8');
});
test('a citation names the file it cites, not the reading position', () => {
  // Prose cites "[099]" for 099 - no.png. Spreads inserted since (36 of them
  // on November 11, 2026) moved the reading order; a single-spread citation
  // must still print the pages of the spread its link opens.
  const content = compileContent({ review: true });
  const byId = new Map(content.spreads.map(s => [s.id, s]));
  const label = s => s.pages === 2 ? `${s.page}–${s.page + 1}` : `${s.page}`;
  const marks = [];
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== 'object') return;
    const id = typeof node.href === 'string' && node.href.match(/^\/read\?spread=(v1-\d{3})$/)?.[1];
    if (id && typeof node.text === 'string') marks.push([id, node.text]);
    Object.values(node).forEach(walk);
  };
  walk(content.articles);
  const late = marks.filter(([id, text]) => byId.get(id).issue === 8 && text === label(byId.get(id)));
  assert.ok(late.length > 0, 'no single-spread citation into chapter 8');
  for (const [id, text] of marks) {
    const spread = byId.get(id);
    if (!/^\d+$|^\d+–\d+$/.test(text) || !text.startsWith(String(spread.page))) continue;
    assert.ok(text === label(spread) || text.startsWith(`${spread.page}–`), `${id} cited as ${text}`);
  }
  assert.ok(marks.some(([id, text]) => id === 'v1-099' && text === label(byId.get('v1-099'))));
});
test("relationship links and reader citations survive conversion without raw Markdown", () => {
  const content = compileContent({ review: true });
  const a = content.articles.find((a) => a.id === "never-die-guy");
  const inline = a.blocks
    .filter((b) => b.type === "paragraph")
    .flatMap((b) => b.content);
  // The link to Stitch lives in the Biography prose now that the
  // Relationships list is gone, so it is plain rather than bold.
  assert.ok(inline.some((n) => n.href === "/wiki/travelers/stitch-up-girl"));
  assert.ok(inline.some((n) => n.href === "/read?spread=v1-012"));
  assert.doesNotMatch(JSON.stringify(a.blocks), /\]\(\.\//);
  assert.ok(a.blocks.some(b => b.type === "heading" && b.id === "recovery-from-fatal-injury"));
  assert.ok(inline.some(n => /full limits of his return remain unexplained/.test(n.text)));
  assert.equal(a.gallery.length, 3);
});

test('illustrations retain source status and target real article sections', () => {
  const { articles, spreads } = compileContent({ review: true });
  for (const article of articles) {
    const headings = article.blocks.filter(b => b.type === 'heading');
    assert.equal(new Set(headings.map(h => h.id)).size, headings.length, article.route);
    for (const panel of article.gallery) {
      assert.ok(spreads.some(s => s.id === panel.id), panel.id);
      assert.ok(panel.status && !['left', 'right', '-'].includes(panel.status), article.route);
      if (panel.section) assert.ok(headings.some(h => h.id === panel.section), `${article.route}#${panel.section}`);
    }
    if (article.category === 'travelers') {
      const powers = article.blocks.findIndex(b => b.type === 'heading' && /^Powers/.test(b.text));
      const rest = article.blocks.slice(powers + 1);
      const end = rest.findIndex(b => b.type === 'heading' && b.level === 2);
      const abilities = end < 0 ? rest : rest.slice(0, end);
      // Ability sections need useful content, not a minimum heading quota.
      assert.ok(abilities.some(b => b.type === 'paragraph' && b.content.some(n => n.text.trim())), article.route);
      assert.ok(!abilities.some(b => b.type === 'table'), article.route);
      assert.ok(article.gallery.some(g => g.section), article.route);
    }
  }
});
test("all emitted article links and anchors resolve", () => {
  const { articles, spreads } = compileContent({ review: true });
  for (const article of articles) {
    const inline = article.blocks.flatMap((b) =>
      b.type === "table"
        ? b.rows.flat(2)
        : b.type === "heading"
        ? []
        : b.content
    );
    for (const { href } of inline) {
      if (!href) continue;
      if (href.startsWith("/read?")) {
        assert.ok(spreads.some((s) => href.endsWith(s.id)));
        continue;
      }
      const [route, anchor] = href.split("#");
      if (["/wiki", "/wiki/issues", "/wiki/travelers", "/play"].includes(route))
        continue;
      const destination = articles.find((a) => a.route === route);
      assert.ok(destination, href);
      if (anchor)
        assert.ok(
          (anchor === "comic-gallery" && destination.gallery.length) ||
            destination.blocks.some(
              (b) => b.type === "heading" && b.id === anchor
            ),
          href
        );
    }
  }
});

test("a private citation or an ordinary review does not suppress a public paragraph", (t) => {
  // Exercise the compiler without tying the regression to current article wording.
  const read = fs.readFileSync.bind(fs);
  t.mock.method(fs, "readFileSync", (file, ...args) => {
    const result = read(file, ...args);
    if (!String(file).endsWith("/places/recovery-lab.md")) return result;
    return result.replace("## Sources", `## At the desk

Stitch reviews the bill with [the General](../characters/travelers/the-general.md). [056][s056] · [Editorial review][N][^bill]

| Desk | Work |
| --- | --- |
| Receiving | A clerk reviews the paperwork. [Casualty review][N] |

[^bill]: The crew keeps a copy. [Casualty review][N]

Review draft: [unused article](./private-draft.md).

## Sources`);
  });
  const { articles, unresolved } = compileContent({ review: true });
  const lab = articles.find(a => a.id === "recovery-lab");
  const start = lab.blocks.findIndex(b => b.id === "at-the-desk");
  assert.ok(start >= 0);
  const [paragraph, table] = lab.blocks.slice(start + 1);
  assert.ok(paragraph.content.some(n => n.text.includes("Stitch reviews the bill")));
  assert.ok(paragraph.content.some(n => n.href === "/wiki/travelers/the-general"));
  assert.ok(paragraph.content.some(n => n.href === "/read?spread=v1-056"));
  assert.ok(paragraph.content.some(n => n.note === "bill"));
  assert.equal(table.rows[1][1][0].text, "A clerk reviews the paperwork.");
  assert.deepEqual(lab.notes.find(n => n.id === "bill").content, [{ text: "The crew keeps a copy." }]);
  assert.doesNotMatch(JSON.stringify(lab), /Editorial review|Casualty review|Review draft|unused article/);
  assert.ok(!unresolved.some(link => link.includes("private-draft")));
});

test("removing private citations leaves readable punctuation", () => {
  const { articles } = compileContent({ review: true });
  for (const article of articles) {
    for (const block of article.blocks) {
      const groups = block.type === 'table' ? block.rows.flat() : block.content ? [block.content] : [];
      for (const nodes of groups) {
        const text = nodes.map(n => n.text).join('');
        assert.doesNotMatch(text, /·\s*·|^\s*·|·\s*$|\.\s*·|\bthe\s+and\s*\./, article.route);
        // The separator between two citations is its own node; prose after a
        // citation never starts with one (a dropped private citation once left
        // "123–124 · She is in constant, severe pain" on Stitch Up Girl).
        nodes.forEach((n, i) => {
          if (i > 0 && nodes[i - 1].href && !n.href && n.text !== " · ")
            assert.doesNotMatch(n.text, /^\s*·/, `${article.route}: ${n.text.slice(0, 60)}`);
        });
        // A citation used as a sentence's subject leaves the verb orphaned once it is dropped.
        const prose = nodes.filter(n => !n.note).map(n => n.text).join('');
        assert.doesNotMatch(prose, / {2}|[.!?] [a-z]|^[a-z]/, `${article.route}: ${prose.slice(0, 80)}`);
      }
    }
  }
  const ndg = articles.find(a => a.id === 'never-die-guy');
  assert.ok(JSON.stringify(ndg.blocks).includes('/read?spread=v1-012'));
});

test("production compilation works without the private parent workspace", async () => {
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const { repo, channelDir } = await import("./content.mjs");
  const dir = path.relative(repo, channelDir);
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "ndg-release-test-"));
  fs.mkdirSync(path.join(fixture, "scripts/wiki"), { recursive: true });
  fs.mkdirSync(path.join(fixture, dir), { recursive: true });
  fs.copyFileSync(
    path.join(repo, "scripts/wiki/content.mjs"),
    path.join(fixture, "scripts/wiki/content.mjs")
  );
  fs.mkdirSync(path.join(fixture, "content/wiki"), { recursive: true });
  fs.copyFileSync(
    path.join(repo, "content/wiki/text.mjs"),
    path.join(fixture, "content/wiki/text.mjs")
  );
  for (const name of ["release.json", "published.json"])
    fs.copyFileSync(
      path.join(channelDir, name),
      path.join(fixture, dir, name)
    );
  const isolated = await import(
    pathToFileURL(path.join(fixture, "scripts/wiki/content.mjs")).href
  );
  // The snapshot is the whole of what production gets. The book can be
  // released with no articles beside it, so compare against the snapshot
  // rather than expecting an empty reader.
  const snapshot = JSON.parse(
    fs.readFileSync(path.join(channelDir, "published.json"), "utf8")
  ).content;
  assert.deepEqual(isolated.compileContent(), snapshot);
  assert.equal(snapshot.review, false);
  fs.writeFileSync(
    path.join(fixture, dir, "release.json"),
    JSON.stringify({ articles: ["characters/travelers/never-die-guy.md"] })
  );
  assert.throws(() => isolated.compileContent(), /stale/);
});

test("staging channel ships its own snapshot with no source paths", async () => {
  const fs = await import("node:fs");
  const os = await import("node:os");
  const path = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const { repo } = await import("./content.mjs");
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "ndg-staging-test-"));
  fs.mkdirSync(path.join(fixture, "scripts/wiki"), { recursive: true });
  fs.mkdirSync(path.join(fixture, "content/wiki/staging"), { recursive: true });
  fs.copyFileSync(
    path.join(repo, "scripts/wiki/content.mjs"),
    path.join(fixture, "scripts/wiki/content.mjs")
  );
  fs.mkdirSync(path.join(fixture, "content/wiki"), { recursive: true });
  fs.copyFileSync(
    path.join(repo, "content/wiki/text.mjs"),
    path.join(fixture, "content/wiki/text.mjs")
  );
  for (const name of ["release.json", "published.json"])
    fs.copyFileSync(
      path.join(repo, "content/wiki/staging", name),
      path.join(fixture, "content/wiki/staging", name)
    );
  // The channel is read once at import, so a separate copy takes the env.
  const previous = process.env.NDG_WIKI_CHANNEL;
  process.env.NDG_WIKI_CHANNEL = "staging";
  let staged;
  try {
    staged = await import(
      pathToFileURL(path.join(fixture, "scripts/wiki/content.mjs")).href
    );
  } finally {
    if (previous === undefined) delete process.env.NDG_WIKI_CHANNEL;
    else process.env.NDG_WIKI_CHANNEL = previous;
  }
  assert.equal(staged.channel, "staging");
  const allowlist = JSON.parse(
    fs.readFileSync(path.join(repo, "content/wiki/staging/release.json"), "utf8")
  ).articles;
  const content = staged.compileContent();
  assert.equal(content.review, false);
  assert.equal(content.articles.length, allowlist.length);
  assert.equal(content.spreads.length, 143);
  const json = JSON.stringify(content);
  for (const pattern of [/\/Users\//, /\.md(?:[)#"])/, /docs\/wiki/, /do-not-publish/])
    assert.doesNotMatch(json, pattern);
});

test('retired guides stay private and filtered sections leave no empty headings', () => {
  const { articles } = compileContent({ review: true });
  assert.doesNotMatch(JSON.stringify(articles), /reading-paths|After Volume 1|supporting-appearances/);
  assert.throws(() => readSource('reading-paths.md'));
  assert.throws(() => readSource('characters/supporting-appearances.md'));
  assert.equal(articles.filter(a => a.category === 'issues').length, 8);
  assert.equal(articles.filter(a => a.category === 'reference').length, 10);
  for (const id of ['superpowers', 'full-time-benefits', 'waivers']) {
    assert.ok(articles.some(a => a.category === 'concepts' && a.id === id));
  }
  assert.ok(articles.some(a => a.category === 'items' && a.id === 'suitcase'));
  for (const article of articles) {
    article.blocks.forEach((block, index) => {
      if (block.type !== 'heading') return;
      const rest = article.blocks.slice(index + 1);
      const end = rest.findIndex(b => b.type === 'heading' && b.level <= block.level);
      assert.ok((end < 0 ? rest : rest.slice(0, end)).some(b => b.type !== 'heading'), `${article.route}#${block.id}`);
    });
  }
});

test('a quote is carried only when the subject actually has one', () => {
  const { articles } = compileContent({ review: true });
  const quoted = articles.filter(a => a.quote);
  assert.ok(quoted.length, 'no quotes compiled at all');

  for (const article of quoted) {
    // The page renders its own quote marks, so the text must not bring its own.
    assert.doesNotMatch(article.quote.text, /^["']|["']$/, article.route);
    assert.equal(article.quote.text, article.quote.text.trim(), article.route);
    assert.ok(article.quote.text.length, article.route);
    // Only a subject that can speak gets a quote; a place cannot.
    assert.ok(['travelers', 'characters'].includes(article.category), article.route);
  }

  // The slot is hidden rather than filled with a placeholder, so an article
  // without a quote must carry no key at all - an empty string would render an
  // empty blockquote.
  for (const article of articles) {
    if (article.quote) continue;
    assert.ok(!('quote' in article), `${article.route} carries an empty quote`);
  }
});

test('a quote cites an issue that exists in the same build', () => {
  const { articles } = compileContent({ review: true });
  const routes = new Set(articles.map(a => a.route));
  const cited = articles.filter(a => a.quote?.issue);
  assert.ok(cited.length, 'no quote cites an issue');

  for (const article of cited) {
    const { issue } = article.quote;
    // The slug is resolved at compile time, so the link cannot outlive its
    // target: a renamed or deselected issue fails the build instead.
    assert.ok(routes.has(issue.route), `${article.route} -> ${issue.route}`);
    const target = articles.find(a => a.route === issue.route);
    assert.equal(target.category, 'issues', article.route);
    assert.equal(target.name, issue.name, article.route);
    assert.equal(target.issue, issue.number, article.route);
    assert.equal(target.volume, issue.volume, article.route);
    assert.ok(!('issueSlug' in article.quote), 'raw slug leaked into client content');
    // The citation is rendered as "Vol. 1 Issue 7", so both parts must be
    // numbers rather than the issue's title.
    assert.equal(typeof issue.number, 'number', article.route);
  }
});

test("the infobox web resolves affiliations and colleagues to real articles; Relationships sections are gone", () => {
  const { articles } = compileContent({ review: true });
  const ndg = articles.find((a) => a.id === "never-die-guy");
  // The K-Crew is Keith and Kevin alone (the creator, December 3, 2026): NDG and Stitch are colleagues, not members.
  assert.deepEqual(ndg.affiliations.map((x) => x.route), ["/wiki/organizations/hero-corp"]);
  for (const id of ["keith-man", "mr-kevin"])
    assert.deepEqual(articles.find((a) => a.id === id).affiliations.map((x) => x.route), ["/wiki/organizations/hero-corp", "/wiki/organizations/k-crew"], id);
  assert.deepEqual(articles.find((a) => a.id === "stitch-up-girl" && a.category === "travelers").affiliations.map((x) => x.route), ["/wiki/organizations/hero-corp"]);
  assert.equal(ndg.worksWith.length, 4);
  assert.ok(ndg.worksWith.every((x) => x.route.startsWith("/wiki/travelers/")));
  const clausen = articles.find((a) => a.id === "clausen");
  assert.deepEqual(clausen.worksWith.map((x) => x.route), ["/wiki/reference/the-escorts"]);
  for (const a of articles) {
    assert.ok(!a.blocks.some((b) => b.type === "heading" && /^Relationships$/i.test(b.text)), a.route);
    assert.ok(Array.isArray(a.affiliations) && Array.isArray(a.worksWith), a.route);
  }
  assert.equal(articles.filter((a) => a.blocks.some((b) => b.type === "heading" && /^Personal life$/i.test(b.text))).length, 4);
});

test("every traveler carries a status and every comic article a derived first appearance", () => {
  const { articles } = compileContent({ review: true });
  for (const a of articles.filter((a) => ["travelers", "reference"].includes(a.category)))
    assert.ok(["Alive", "Deceased", "Unknown"].includes(a.status?.value), a.route);
  const first = Object.fromEntries(articles.map((a) => [a.id, a.firstAppearance?.number]));
  assert.equal(first["never-die-guy"], 1);
  assert.equal(first["stitch-up-girl"], 3);
  assert.equal(first["clausen"], 5);
  assert.equal(first["the-crater"], 1);
  assert.equal(first["service-time"], 6);
  // World background cites nothing, so it has none; everything else does.
  for (const a of articles)
    assert.equal(!!a.firstAppearance, a.spoilerScope !== "world-background", a.route);
  const a = articles.find((a) => a.id === "clausen");
  assert.equal(a.firstAppearance.route, "/wiki/issues/you-all-come-cheap");
  assert.doesNotMatch(JSON.stringify(articles), /firstAppearanceSlug|statusNote/);
});

test("every comic citation is a page number, one shorthand across the wiki", () => {
  const { articles, spreads } = compileContent({ review: true });
  // Pages run from 1 in each chapter (December 6, 2026): two per landscape spread, one per portrait.
  let expected = 1;
  let chapter;
  for (const s of spreads) {
    if (s.issue !== chapter) { chapter = s.issue; expected = 1; }
    assert.equal(s.page, expected);
    expected += s.pages;
  }
  // By ID: since the November 11, 2026 inserts a spread's reading order is no longer its number.
  const spread040 = spreads.find((s) => s.id === 'v1-040');
  assert.equal(spread040.pages, 2);
  const ndg = articles.find((a) => a.id === "keith-man");
  const cite = ndg.blocks.flatMap((b) => b.type === "paragraph" ? b.content : []).find((n) => n.href === "/read?spread=" + spread040.id);
  assert.equal(cite.text, `${spread040.page}–${spread040.page + 1}`);
  assert.ok(ndg.gallery.every((p) => /^\d+–\d+$/.test(p.cite)), "gallery panels carry their page cite");
  let count = 0;
  for (const a of articles) for (const b of a.blocks) {
    const groups = b.type === "table" ? b.rows.flat() : b.content ? [b.content] : [];
    for (const nodes of groups) for (const n of nodes) {
      if (!n.href?.startsWith("/read?spread=")) continue;
      count++;
      assert.match(n.text, /^\d+(–\d+)?$/, `${a.route}: "${n.text}"`);
      assert.doesNotMatch(n.text, /^0/, `${a.route}: "${n.text}" is a spread number, not a page`);
    }
  }
  assert.ok(count > 150);
});

test("footnotes lift out of the prose, take letters by first use, and every mark has a note", () => {
  const { articles } = compileContent({ review: true });
  const keith = articles.find((a) => a.id === "keith-man");
  assert.deepEqual(keith.notes.map((n) => n.id), ["pagination", "selective"]);
  const marks = [];
  for (const b of keith.blocks) { const groups = b.type === "table" ? b.rows.flat() : b.content ? [b.content] : []; for (const nodes of groups) for (const n of nodes) if (n.note) marks.push(n.text + ":" + n.note); }
  assert.deepEqual(marks, ["a:pagination", "b:selective"]);
  assert.doesNotMatch(JSON.stringify(articles), /\[\^/);
  const noted = articles.filter((a) => a.notes.length);
  assert.ok(noted.length >= 13, String(noted.length));
  for (const a of noted) for (const n of a.notes) assert.ok(n.content.some((x) => x.text.length > 20), a.route);
  // A summary is prose only: no note letter, no citation, no dangling separator.
  for (const a of articles) {
    const lead = leadText(a);
    assert.doesNotMatch(lead, /[.!?"\u201d][a-z]$|\s[a-z]$|·\s*$|(?:^|[\s.!?])\?$/, `${a.route}: ${lead.slice(-40)}`);
    if (a.category === "issues") assert.ok(lead.length > 0, a.route);
    for (const g of a.gallery) for (const t of [g.caption, g.status]) assert.doesNotMatch(t, /\s[a-z]$|\?$/, `${a.route}: ${t}`);
  }
});

test("sources map wiki articles to the company's public site with absolute links", () => {
  const { articles } = compileContent({ review: true });
  const waivers = articles.find((a) => a.id === "waivers");
  assert.deepEqual(waivers.sources, [{ kind: "hero-corp", title: "Safety", url: "https://herocorpusa.com/responsibility/safety", site: "HERO CORP USA" }]);
  for (const a of articles) for (const s of a.sources ?? []) assert.match(s.url, /^https:\/\/herocorpusa\.com\//);
  assert.ok(articles.filter((a) => a.sources).length >= 20);
  assert.equal(articles.find((a) => a.id === "supply-drop").sources, undefined);
});

test("no published link to a wiki page loses its target", () => {
  // The adapter drops an unmapped href silently, so a link to an unregistered
  // article reads fine and goes nowhere. Register the article, then link it.
  const { unresolved } = compileContent({ review: true });
  assert.deepEqual(unresolved, []);
  const staged = compileContent({ review: false });
  assert.deepEqual(staged.unresolved ?? [], []);
});

test("the event articles are registered under the Events category and linked both ways", () => {
  const { articles } = compileContent({ review: true });
  const events = articles.filter((a) => a.category === "events");
  assert.deepEqual(events.map((a) => a.id).sort(), ["hell-gate", "point-pleasant-disaster"]);
  const linksTo = (route) => articles.filter((a) => a.route !== route && a.blocks.some((b) => b.type !== "heading" && b.type !== "table" && b.content.some((n) => n.href === route)));
  assert.ok(linksTo("/wiki/events/point-pleasant-disaster").length >= 12, "the disaster is linked from the articles that used the venue anchor");
  assert.ok(linksTo("/wiki/events/hell-gate").length >= 11, "the event has incoming links");
  const saucer = articles.find((a) => a.id === "the-dying-saucer");
  assert.ok(saucer.blocks.some((b) => b.type === "heading" && b.id === "destruction"), "the venue keeps its #destruction anchor");
});

test("comic appearances are a named body section with the same two columns everywhere", () => {
  const { articles } = compileContent({ review: true });
  let tables = 0;
  for (const a of articles) {
    let section = null;
    for (const b of a.blocks) {
      if (b.type === "heading") { section = b.text; continue; }
      if (section === "Keep reading" && b.type === "paragraph") assert.ok(!/^In the comic/.test(b.content[0]?.text ?? ""), `${a.route} lists its appearances under Keep reading`);
      if (b.type === "table" && /^(In the comic|Selected appearances)$/.test(section)) {
        tables++;
        assert.equal(b.rows[0].length, 2, `${a.route} ${section}`);
        assert.equal(b.rows[0][0][0].text, "Issue", `${a.route} ${section}`);
        assert.equal(b.rows[0][1][0].text, "In this issue", `${a.route} ${section}`);
        for (const row of b.rows.slice(1)) assert.ok(row[0].some((n) => n.href?.startsWith("/wiki/issues/")), `${a.route} ${section}: an issue cell links its guide`);
      }
    }
  }
  // Thirteen migrated articles in the review compile (Supporting appearances is not selected) and the five character tables.
  assert.ok(tables >= 18, `expected the thirteen migrated tables and the five character tables, found ${tables}`);
});

test("no two articles share a name since the doorway joined its event; the qualifier waits for the next pair", () => {
  // Hell Gate was a place and an event until December 4, 2026, when the event
  // became Hell Hole and took the doorway in (docs/handoff/2026-12-03-diepedia-print-canon-refresh.md).
  const { articles } = compileContent({ review: true });
  const names = articles.map((a) => a.name);
  assert.equal(new Set(names).size, names.length, "two articles share a name");
  assert.deepEqual(articles.filter((a) => a.qualifier), []);
  const hole = articles.find((a) => a.route === "/wiki/events/hell-gate");
  assert.equal(hole.name, "Hell Hole");
  assert.deepEqual(hole.aliases, ["Hell Gate"]);
  assert.equal(articles.find((a) => a.route === "/wiki/places/hell")?.name, "Hell");
  assert.equal(articles.find((a) => a.route === "/wiki/places/bad-door"), undefined);
});

test("equipment slots match their section block for block, so a slot never hides the row", () => {
  const { articles, spreads } = compileContent({ review: true });
  const equipment = JSON.parse(fs.readFileSync(new URL("../../content/wiki/equipment.json", import.meta.url), "utf8"));
  assert.equal(equipment.articles.length, 6);
  for (const entry of equipment.articles) {
    const article = articles.find((a) => a.route === entry.article);
    assert.ok(article, entry.article);
    const start = article.blocks.findIndex((b) => b.type === "heading" && b.id === equipment.section);
    assert.ok(start >= 0, `${entry.article} has no ${equipment.section} section`);
    const rest = article.blocks.slice(start + 1);
    const end = rest.findIndex((b) => b.type === "heading");
    const blocks = end < 0 ? rest : rest.slice(0, end);
    assert.equal(blocks.length, entry.assets.length, entry.article);
    assert.ok(blocks.every((b) => b.type === "paragraph"), entry.article);
    assert.equal(new Set(entry.assets.map((a) => a.id)).size, entry.assets.length, entry.article);
    for (const asset of entry.assets) {
      assert.ok(asset.subject, `${entry.article}: ${asset.id} names its subject`);
      if (asset.sourceSpread) assert.ok(spreads.some((s) => s.id === asset.sourceSpread), `${entry.article}: ${asset.id} cites a known spread`);
      // A packaged image is a real file with its size, so the row lays out before it loads.
      if (asset.image) {
        assert.ok(asset.width > 0 && asset.height > 0, `${entry.article}: ${asset.id} carries its pixel size`);
        assert.ok(fs.existsSync(new URL(`../../apps/web/public${asset.image}`, import.meta.url)), `${entry.article}: ${asset.id} image exists`);
      }
      // The full tier, where the slot has one, is a real file at least as large as the shown one.
      if (asset.full) {
        assert.ok(asset.fullWidth >= asset.width && asset.fullHeight >= asset.height, `${entry.article}: ${asset.id} full tier is not larger`);
        assert.ok(fs.existsSync(new URL(`../../apps/web/public${asset.full}`, import.meta.url)), `${entry.article}: ${asset.id} full file exists`);
      }
    }
  }
});

test("the reader's slice carries the spreads and the issue guides' lead lines, and no article body", () => {
  // The staging snapshot, so the case runs without the private workspace and
  // has issue guides to slice (the release snapshot has no articles yet).
  const { content } = JSON.parse(fs.readFileSync(new URL("../../content/wiki/staging/published.json", import.meta.url), "utf8"));
  const slice = readerContent(content);
  assert.equal(slice.review, content.review);
  assert.equal(slice.spreads, content.spreads);
  const guides = content.articles.filter((a) => a.category === "issues").sort((a, b) => a.issue - b.issue);
  assert.ok(guides.length > 0);
  assert.deepEqual(
    slice.issues,
    guides.map((a) => ({ id: a.id, name: a.name, route: a.route, issue: a.issue, lead: leadText(a) }))
  );
  for (const issue of slice.issues) assert.ok(issue.lead.length > 0, `${issue.route} has a lead line`);
  // No block, gallery or note survives into the slice.
  assert.doesNotMatch(JSON.stringify(slice.issues), /"(blocks|gallery|notes|sources)"/);
  assert.ok(JSON.stringify(slice).length < JSON.stringify(content).length / 4);
});

test('the dice-game article connects the comic product to Play in sources and staging', () => {
  const staging = JSON.parse(fs.readFileSync(new URL('../../content/wiki/staging/published.json', import.meta.url), 'utf8'));
  for (const content of [compileContent({ review: true }), staging.content]) {
    const route = '/wiki/items/never-die-guy-dice-game';
    const game = content.articles.find(a => a.route === route);
    assert.ok(game, 'game article is registered');
    const links = a => [...JSON.stringify(a.blocks).matchAll(/"href":"([^"\n]+)"/g)].map(m => m[1]);
    assert.ok(links(game).includes('/play'), 'Play survives Markdown conversion');
    assert.ok(links(game).includes('/read?spread=v1-019'), 'the billboard citation opens its source');
    for (const referrer of ['/wiki/travelers/never-die-guy', '/wiki/organizations/hero-corp', '/wiki/organizations/the-directors', '/wiki/places/jersey-city']) {
      const article = content.articles.find(a => a.route === referrer);
      assert.ok(links(article).includes(route), `${referrer} links to the game`);
      assert.ok(links(game).includes(referrer), `the game links back to ${referrer}`);
    }
    assert.doesNotMatch(JSON.stringify(game), /\.md|\/Users\/|reconciliation/);
  }
});
