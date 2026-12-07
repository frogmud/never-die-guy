import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { leadText, plainText } from "../../content/wiki/text.mjs";

export const repo = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../.."
);
const wikiRoot = path.resolve(repo, "../docs/wiki");
// Which release a hosting build ships. Production reads content/wiki. The
// `staging` branch on Vercel (VERCEL_GIT_COMMIT_REF is set by the platform;
// NDG_WIKI_CHANNEL overrides it anywhere else) reads content/wiki/staging, a
// snapshot cut for the protected preview and never a decision to publish.
// One more branch reads staging while its preview is the proof of the reading
// face: an article has to be there to be read (November 21, 2026). A preview
// asks for a login like staging's own. Take the name out when the branch merges.
const STAGING_REFS = ["staging"];
export const channel =
  process.env.NDG_WIKI_CHANNEL ??
  (STAGING_REFS.includes(process.env.VERCEL_GIT_COMMIT_REF) ? "staging" : "release");
if (!["release", "staging"].includes(channel))
  throw new Error(`Unknown wiki channel "${channel}"`);
export const channelDir = path.join(
  repo,
  channel === "staging" ? "content/wiki/staging" : "content/wiki"
);
const selection = path.resolve(
  repo,
  "../comic/Final Artwork - Vol 1/selection-manifest.json"
);
/**
 * Spreads with a place in the book and no artwork yet. They release with the
 * book and the reader shows "Artwork to come" in their place, so the pages
 * after them keep the numbers they will have. Remove an ID when its art is
 * hosted (hosted-art.test.ts refuses one that is both).
 */
export const awaitingArt = [
  // Empty since November 14, 2026: every spread of Volume 1 is drawn.
  // The last three (104, 105, 106) landed that day; 107 was nixed on November 13.
];
export const sources = [
  ...[
    "never-die-guy",
    "keith-man",
    "mr-kevin",
    "stitch-up-girl",
    "the-general",
    "clausen",
  ].map((s) => `characters/travelers/${s}.md`),
  "organizations/hero-corp.md",
  "organizations/the-directors.md",
  "organizations/k-crew.md",
  "organizations/america.md",
  "places/the-dying-saucer.md",
  "places/jersey-city.md",
  "places/the-crater.md",
  "places/hell.md",
  "places/the-bridge.md",
  "places/hero-corp-skyway.md",
  "places/hero-corp-headquarters.md",
  "places/secure-receiving.md",
  "places/directors-boardroom.md",
  "places/recovery-lab.md",
  "places/the-penthouse.md",
  "concepts/recovery-and-return-anchors.md",
  "concepts/infernal-filing.md",
  "concepts/waivers.md",
  "concepts/superpowers.md",
  "concepts/full-time-benefits.md",
  "items/retrieval-casket-and-key.md",
  "items/suitcase.md",
  "items/never-die-guy-dice-game.md",
  "events/point-pleasant-disaster.md",
  "events/hell-gate.md",
  ...[
    "the-escorts",
    "boots",
    "receptionist",
    "security-guard",
    "receiving-crew",
    "construction-worker",
    "fireworks-fans",
    "camera-operator",
    "ticket-attendant",
    "pier-repair-crew",
  ].map((s) => `characters/${s}.md`),
  ...[
    "supply-drop",
    "vacation",
    "stitch-up-girl",
    "throw-bones",
    "you-all-come-cheap",
    "service-time",
    "people-live-everywhere",
    "oy",
  ].map((s) => `issues/${s}.md`),
];
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^\w -]/g, "")
    .replace(/ /g, "-");
const artworkSections = new Set(["Artwork candidates", "Selected artwork", "Selected appearances and artwork"]);
export function readSource(relative) {
  if (!sources.includes(relative))
    throw new Error("Source is not in the reviewed article allowlist");
  const source = fs.readFileSync(path.join(wikiRoot, relative), "utf8");
  const match = source.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) throw new Error(`Missing metadata: ${relative}`);
  const meta = Object.fromEntries(
    [...match[1].matchAll(/^(\w+): (.+)$/gm)].map((m) => [m[1], m[2]])
  );
  // Block lists (`aliases:` followed by `  - value` lines) are not scalars, so
  // they need their own pass.
  for (const m of match[1].matchAll(/^(\w+):\n((?:[ \t]+-[ \t]+.+\n?)+)/gm)) {
    meta[m[1]] = [...m[2].matchAll(/^[ \t]+-[ \t]+(.+)$/gm)].map((x) =>
      x[1].trim()
    );
  }
  if (meta.publicationStatus === "do-not-publish")
    throw new Error("Internal source cannot be exported");
  return { relative, meta, body: source.slice(match[0].length) };
}
export const RELEASABLE_STATUS = new Set(["published", "staging"]);
/** Pages in a spread: wider than 1.2 times its height is two facing pages, else one. */
const pagesIn = ([width, height]) => (width > height * 1.2 ? 2 : 1);
/** The size a spread is numbered by: its hosted derivative where one exists, else the master's pixels. */
const measured = (id, pixels, hostedSlots) => {
  const hosted = hostedSlots[`reader:${id}`];
  return hosted ? [hosted.width, hosted.height] : pixels;
};
/**
 * Page numbers for a snapshot cut before spreads carried them. The release
 * snapshot (content/wiki/published.json) predates `page` and `pages`, and the
 * reader printed "NaN of NaN" from it. A spread that lacks them is numbered by
 * compileContent's rule, counting from 1 in each chapter in reading order; a
 * spread that carries them keeps them and the count continues after it, so a
 * current snapshot comes back exactly as it is.
 */
export function numberPages(spreads, hostedSlots) {
  if (spreads.every((s) => s.page !== undefined && s.pages !== undefined)) return spreads;
  const numbered = new Map();
  let nextPage = 1;
  let chapter;
  for (const s of [...spreads].sort((a, b) => a.order - b.order)) {
    if (s.issue !== chapter) { chapter = s.issue; nextPage = 1; }
    const carried = s.page !== undefined && s.pages !== undefined;
    const spread = carried
      ? s
      : { ...s, page: nextPage, pages: pagesIn(measured(s.id, [s.width, s.height], hostedSlots)) };
    numbered.set(s.id, spread);
    nextPage = spread.page + spread.pages;
  }
  return spreads.map((s) => numbered.get(s.id));
}
export function compileContent({ review = false, fromSources = false } = {}) {
  const release = JSON.parse(
    fs.readFileSync(path.join(channelDir, "release.json"), "utf8")
  );
  if (
    !Array.isArray(release.articles) ||
    release.articles.some((s) => !sources.includes(s))
  )
    throw new Error("Invalid release allowlist");
  // Hosting builds use a reviewed snapshot inside this repo, never the private parent workspace.
  if (!review && !fromSources) {
    const snapshot = JSON.parse(
      fs.readFileSync(path.join(channelDir, "published.json"), "utf8")
    );
    if (
      JSON.stringify(snapshot.sourceFiles) !==
        JSON.stringify(release.articles) ||
      snapshot.content?.review !== false ||
      snapshot.content?.articles?.length !== release.articles.length ||
      !Array.isArray(snapshot.content?.spreads)
    )
      throw new Error(
        "Release snapshot is stale. Prepare the selected release from the editorial workspace."
      );
    return snapshot.content;
  }
  const records = (review ? sources : release.articles).map(readSource);
  // The book releases on its own terms: a spread is public when its hosted
  // derivative exists (content/wiki/hosted-art.json, written from the private
  // selection ledger), whether or not any article is released alongside it.
  const hostedSlots = JSON.parse(
    fs.readFileSync(path.join(repo, "content/wiki/hosted-art.json"), "utf8")
  ).slots;
  const releasedSpread = (s) => `reader:${s.id}` in hostedSlots || awaitingArt.includes(s.id);
  // `published` is the publication decision. `staging` builds the same way but
  // reads as what it is in release.json and the source frontmatter: a snapshot
  // cut for a preview, not a decision to publish. On the staging channel the
  // allowlist itself is the staging sign-off, so drafts may ship to the
  // protected preview; `do-not-publish` sources are refused by readSource.
  if (
    !review &&
    channel !== "staging" &&
    records.some((r) => !RELEASABLE_STATUS.has(r.meta.publicationStatus))
  )
    throw new Error("Release includes an unpublished article");
  const mapping = new Map(
    records.map((r) => [
      path.join(wikiRoot, r.relative),
      `/wiki/${r.meta.category}/${r.meta.slug}`,
    ])
  );
  const manifest = JSON.parse(fs.readFileSync(selection, "utf8")).main;
  const identities = JSON.parse(
    fs.readFileSync(path.join(repo, "content/wiki/spreads.json"), "utf8")
  );
  const spreadId = (s) => {
    const id = identities.find((i) => i.destination === s.destination)?.id;
    if (!id) throw new Error("Selected spread needs a persistent ID");
    return id;
  };
  // Page numbers for the digital edition, the unit the wiki cites. A portrait
  // composition is one page and a landscape one is two, the same rule the
  // reader splits by, measured on the hosted derivative where one exists so
  // the number the wiki prints is the number the reader shows. Since December
  // 6, 2026 the book is read a chapter at a time and numbering starts at 1 in
  // each chapter (the creator's word; the print edition numbers the volume
  // through). Covers, leaves and breaks sit outside it.
  let nextPage = 1;
  let chapter;
  const spreads = manifest.map((s) => {
    if (s.issue !== chapter) { chapter = s.issue; nextPage = 1; }
    const id = spreadId(s);
    const pages = pagesIn(measured(id, s.pixels, hostedSlots));
    const page = nextPage;
    nextPage += pages;
    return { id, order: s.order, issue: s.issue, width: s.pixels[0], height: s.pixels[1], page, pages };
  });
  /** "78–79" for a two-page spread, "55" for a single page. */
  const pageLabel = (spread) => spread.pages === 2 ? `${spread.page}–${spread.page + 1}` : `${spread.page}`;
  const byId = new Map(spreads.map((s) => [s.id, s]));
  // Keyed by the file number the prose cites ("096" is 096 - keep-moving.png),
  // not by reading order: a spread inserted later (the chapter 8 divider,
  // 096a) moves the reading order and must not move a citation.
  const fileNumber = (destination) => path.basename(destination).match(/^(\d{3}) - /)?.[1];
  const byOrder = new Map(
    manifest.map((s) => [fileNumber(s.destination), byId.get(spreadId(s))]).filter(([n]) => n)
  );
  /**
   * The citation as printed: the source cites spreads by their three-digit
   * order, "040" or "028–043", and the page reads as pages, "79–80" or
   * "55–86". Anything else stays as written.
   */
  const citeText = (text, href) => {
    const target = byId.get(new URL(href, "https://local.invalid").searchParams.get("spread"));
    const m = text.match(/^\s*(?:Spreads?\s+)?(\d{3})(?:\s*[–-]\s*(\d{3}))?\s*$/);
    if (!target || !m) return text;
    const first = byOrder.get(m[1]) ?? target;
    let last = m[2] ? byOrder.get(m[2]) : undefined;
    // Pages restart in each chapter, so a run that crosses into the next one
    // prints its first chapter's part: the link opens there.
    if (last && last.issue !== first.issue) last = spreads.filter((s) => s.issue === first.issue).at(-1);
    return last ? `${first.page}–${last.page + last.pages - 1}` : pageLabel(first);
  };
  if (!review && !records.length)
    return { review: false, articles: [], spreads: spreads.filter(releasedSpread) };
  const unresolved = [];
  function article(r) {
    const references = Object.fromEntries(
      [...r.body.matchAll(/^\[([^\]]+)\]:\s+(\S+)/gm)].map((m) => [m[1], m[2]])
    );
    const resolve = (url, missingLinks) => {
      if (!url) return undefined;
      // Explicit app destination for the in-comic game; keep other paths private.
      if (url === "/play") return url;
      if (url.startsWith("#")) return url;
      const [raw, anchor] = url.split("#");
      let decoded;
      try {
        decoded = decodeURIComponent(raw);
      } catch {
        return undefined;
      }
      const absolute = path.resolve(
        wikiRoot,
        path.dirname(r.relative),
        decoded
      );
      const mapped = mapping.get(absolute);
      if (mapped)
        return (
          mapped +
          (anchor
            ? "#" +
              (["selected-artwork", "artwork-candidates", "selected-appearances-and-artwork"].includes(anchor)
                ? "comic-gallery"
                : anchor)
            : "")
        );
      if (absolute === path.join(wikiRoot, 'README.md')) return '/wiki';
      if (/\/issues\/README\.md$/.test(absolute)) return "/wiki/issues";
      if (/\/characters\/travelers\/README\.md$/.test(absolute))
        return "/wiki/travelers";
      const spread = manifest.find(
        (s) => absolute === path.resolve(path.dirname(selection), s.destination)
      );
      if (spread) return `/read?spread=${spreadId(spread)}`;
      // A link to a wiki page that is not in this build loses its href
      // silently in the output; record it so a test can refuse the build.
      const inWiki = path.relative(wikiRoot, absolute);
      if (/\.md$/.test(decoded) && !inWiki.startsWith("..") && !/^(reconciliation|internal|sources|editorial)\//.test(inWiki))
        missingLinks.push(`${path.relative(wikiRoot, path.resolve(wikiRoot, r.relative))} -> ${inWiki}`);
      return undefined;
    };
    function inline(text, missingLinks = unresolved) {
      const nodes = [];
      // `[^id]` is a footnote mark; its letter is assigned once the article's
      // notes are ordered by first use, so the text is filled in below.
      const pattern =
        /\[\^([\w-]+)\]|\[([^\]]+)\](?:\(([^)]+)\)|\[([^\]]+)\])|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
      let start = 0,
        m;
      while ((m = pattern.exec(text))) {
        if (m.index > start) nodes.push({ text: text.slice(start, m.index) });
        if (m[1]) nodes.push({ text: "?", note: m[1] });
        else if (m[2]) {
          const href = resolve(m[3] || references[m[4]], missingLinks);
          // Editorial reference citations have no public target and are omitted.
          if (href || !m[4]) {
            const label = m[2].replace(/\*/g, "");
            nodes.push({
              text: href?.startsWith("/read?spread=") ? citeText(label, href) : label,
              ...(href ? { href } : {}),
            });
          }
        } else if (m[5] || m[6])
          nodes.push(
            ...inline(m[5] || m[6], missingLinks).map((n) => ({
              ...n,
              style: m[5] ? "strong" : "em",
            }))
          );
        else nodes.push({ text: m[7], style: "code" });
        start = pattern.lastIndex;
      }
      if (start < text.length) nodes.push({ text: text.slice(start) });
      // Private citations can leave adjacent punctuation fragments.
      const joined = [];
      for (const node of nodes) {
        const previous = joined.at(-1);
        if (!node.href && !node.style && !node.note && previous && !previous.href && !previous.style && !previous.note)
          previous.text += node.text;
        else joined.push({ ...node });
      }
      return joined
        .map((n, i, all) => {
          let text = n.text
            .replace(/(?:\s*·\s*){2,}/g, " · ")
            .replace(/([.!?])\s*·\s*/g, "$1 ");
          if (n.style !== "code") text = text.replace(/ {2,}/g, " ");
          if (i === 0) text = text.replace(/^[ ;·]+/, "");
          // A private citation dropped between a public one and its prose
          // leaves the separator at the head of the prose. The separator
          // between two public citations is a node of its own and stays.
          else if (all[i - 1].href && !n.href && !/^[ ;·]*$/.test(text)) text = text.replace(/^\s*·\s*/, " ");
          if (i === all.length - 1) text = text.replace(/[ ;·]+$/, "");
          return { ...n, text };
        })
        .filter((n) => n.text !== "")
        .flatMap((n, i, all) =>
          i > 0 && n.href && all[i - 1].href ? [{ text: " · " }, n] : [n]
        );
    }
    // Footnote definitions, `[^id]: text`, live anywhere in the source and
    // are lifted out of the prose here; the Notes section renders them.
    const noteDefs = {};
    const bodyText = r.body.replace(/^\[\^([\w-]+)\]:[ \t]+(.+)$/gm, (_, id, text) => { noteDefs[id] = text.trim(); return ""; });
    const lines = bodyText.split("\n");
    const blocks = [],
      gallery = [];
    const headingIds = new Map();
    let section = "",
      skip = false;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i].trim();
      if (
        !l ||
        l.startsWith(">") ||
        /^\[[^\]]+\]:/.test(l) ||
        l.startsWith("# ")
      )
        continue;
      if (/^#{2,4} /.test(l)) {
        section = l.replace(/^#+ /, "");
        skip = ["Sources", "Issue reference"].includes(section);
        if (!skip && !artworkSections.has(section)) {
          const base = slugify(section);
          const occurrence = (headingIds.get(base) || 0) + 1;
          headingIds.set(base, occurrence);
          blocks.push({
            type: "heading",
            level: l.match(/^#+/)[0].length,
            id: occurrence === 1 ? base : `${base}-${occurrence}`,
            text: section,
          });
        }
        continue;
      }
      if (skip) continue;
      if (l.startsWith("|")) {
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          const cells = lines[i]
            .trim()
            .replace(/^\||\|$/g, "")
            .split("|")
            .map((s) => s.trim());
          if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
          i++;
        }
        i--;
        if (artworkSections.has(section)) {
          const sectionColumn = rows[0].findIndex(c => c.toLowerCase() === "section");
          const sideColumn = rows[0].findIndex(c => c.toLowerCase() === "side");
          const statusColumn = rows[0].findIndex(c => /status/i.test(c));
          for (const row of rows.slice(1)) {
            const tokens = inline(row[0]);
            const ref = tokens.find((t) => t.href?.startsWith("/read?"));
            if (ref)
              gallery.push({
                id: new URL(ref.href, "https://local.invalid").searchParams.get(
                  "spread"
                ),
                cite: citeText("000", ref.href) === "000"
                  ? undefined
                  : pageLabel(byId.get(new URL(ref.href, "https://local.invalid").searchParams.get("spread"))),
                caption: plainText(inline(row[1])),
                status: plainText(inline(row[statusColumn < 0 ? row.length - 1 : statusColumn] || "")),
                ...(sectionColumn >= 0 && row[sectionColumn] && row[sectionColumn] !== "-"
                  ? { section: row[sectionColumn].replace(/^#/, "") } : {}),
                ...(sideColumn >= 0 && row[sideColumn] && row[sideColumn] !== "-"
                  ? { side: row[sideColumn].toLowerCase() } : {}),
              });
          }
        } else
          blocks.push({
            type: "table",
            rows: rows.map((row) =>
              row.map((cell) => {
                const value = inline(cell);
                return value.length
                  ? value
                  : [{ text: "Source reference pending" }];
              })
            ),
          });
        continue;
      }
      if (/^[-*] /.test(l)) {
        blocks.push({ type: "list-item", content: inline(l.slice(2)) });
        continue;
      }
      let paragraph = l;
      // A hatnote is its one line: prose on the next line is the section's
      // first paragraph, with or without a blank line between them.
      while (
        !/^Main articles?:/i.test(l) &&
        i + 1 < lines.length &&
        lines[i + 1].trim() &&
        !/^(#|\||>|\[|[-*] )/.test(lines[i + 1])
      )
        paragraph += " " + lines[++i].trim();
      if (/^\*\*Volume 1/.test(paragraph)) continue;
      // Classify the visible prose. Private evidence labels such as "Casualty
      // review" are dropped by inline() and say nothing about the paragraph.
      const missingLinks = [];
      const content = inline(paragraph, missingLinks);
      const prose = plainText(content);
      // A hatnote: "Main article: [K-Crew](...)" on the line under a heading
      // names the article or articles the section summarises. It is the
      // heading's, not a paragraph, so an otherwise empty section stays empty.
      if (/^Main articles?:/i.test(prose)) {
        const heading = blocks.at(-1);
        const routes = content.filter((n) => n.href?.startsWith("/wiki/")).map((n) => n.href);
        if (heading?.type !== "heading" || !routes.length)
          throw new Error(`${r.relative}: "${prose}" must sit directly under a heading and link an article`);
        unresolved.push(...missingLinks);
        heading.main = routes;
        continue;
      }
      if (/editorial|print page numbers|print pagination|source-linked|gallery candidates|not a complete|not an exhaustive|not a full|not approved|not yet connected|publication|portrait exports|source spread IDs|manifest|current creator contents|source records|source notes|claim packet/i.test(prose)) continue;
      if (/^(?:for )?review\s*:|\breview (?:copy|draft|images|notes?)\b|\b(?:artwork|captions?|crops?|draft|article|lettering|exports?) (?:is |are |remains? )?(?:under|pending) review\b/i.test(prose)) continue;
      if (artworkSections.has(section) && /\bspreads? \d{3}[–-]\d{3}\b/i.test(prose)) continue;
      if (content.length) {
        unresolved.push(...missingLinks);
        blocks.push({ type: "paragraph", content });
      }
    }
    // Notes in order of first use; each mark takes its letter here so the page
    // can render [a], [b] without knowing the order itself.
    const noteOrder = [];
    const mark = (nodes) => nodes.forEach((n) => { if (!n.note) return; if (!(n.note in noteDefs)) throw new Error(`${r.relative} uses undefined note [^${n.note}]`); if (!noteOrder.includes(n.note)) noteOrder.push(n.note); n.text = String.fromCharCode(97 + noteOrder.indexOf(n.note)); });
    for (const block of blocks) { if (block.type === "table") block.rows.forEach((row) => row.forEach(mark)); else if (block.type !== "heading") mark(block.content); }
    const notes = noteOrder.map((id) => ({ id, content: inline(noteDefs[id]) }));
    for (const note of notes) mark(note.content);
    return {
      id: r.meta.slug,
      notes,
      category: r.meta.category,
      name: r.meta.name,
      route: mapping.get(path.join(wikiRoot, r.relative)),
      spoilerScope: r.meta.spoilerScope,
      issue: r.meta.issue ? Number(r.meta.issue) : undefined,
      volume: r.meta.volume ? Number(r.meta.volume) : undefined,
      aliases: Array.isArray(r.meta.aliases) ? r.meta.aliases : [],
      // Slugs here; resolved to articles once every article exists, below.
      affiliationSlugs: Array.isArray(r.meta.affiliations) ? r.meta.affiliations : [],
      worksWithSlugs: Array.isArray(r.meta.worksWith) ? r.meta.worksWith : [],
      updated: r.meta.updated,
      // Optional, characters only. Where the subject stands at the end of the
      // article's spoiler scope. The page hides it behind a show/hide link, the
      // way fandom infoboxes do, so it is safe to carry on every character.
      ...(typeof r.meta.status === "string" && r.meta.status.trim()
        ? { status: { value: r.meta.status.trim() } }
        : {}),
      // Optional override for the derived first appearance below: the slug of
      // the issue article. Resolved after every article exists, or the build
      // fails, so it can never name an issue that is not in this build.
      ...(r.meta.firstAppearance
        ? { firstAppearanceSlug: String(r.meta.firstAppearance).trim() }
        : {}),
      // Optional. Surrounding quote marks are stripped so the source can be
      // written either way and the rendered quote marks stay the page's.
      ...(typeof r.meta.quote === "string" && r.meta.quote.trim()
        ? {
            quote: {
              text: r.meta.quote.trim().replace(/^["']|["']$/g, ""),
              ...(r.meta.quoteSource
                ? { source: r.meta.quoteSource.trim() }
                : {}),
              // Resolved to a real issue article below, or the build fails.
              ...(r.meta.quoteIssue
                ? { issueSlug: String(r.meta.quoteIssue).trim() }
                : {}),
            },
          }
        : {}),
      // Omitted editorial paragraphs must not leave empty headings in the article or contents.
      blocks: blocks.filter((block, i) => {
        if (block.type !== 'heading') return true;
        for (const next of blocks.slice(i + 1)) {
          if (next.type !== 'heading') return true;
          if (next.level <= block.level) return false;
        }
        return false;
      }),
      gallery,
      review,
    };
  }
  function firstIssue(a, articles, spreads) {
    const issues = articles.filter((i) => i.category === "issues");
    if (a.firstAppearanceSlug) {
      const issue = issues.find((i) => i.id === a.firstAppearanceSlug);
      if (!issue)
        throw new Error(`${a.route} first appears in unknown issue "${a.firstAppearanceSlug}"`);
      return issue;
    }
    if (a.category === "issues") return a;
    const hrefs = [];
    const walk = (nodes) => nodes.forEach((n) => n.href && hrefs.push(n.href));
    for (const block of a.blocks) {
      if (block.type === "table") block.rows.forEach((row) => row.forEach(walk));
      else if (block.type !== "heading") walk(block.content);
    }
    const numbers = [
      ...hrefs.map((h) => issues.find((i) => i.route === h.split("#")[0])?.issue),
      ...[...hrefs.map((h) => h.match(/^\/read\?spread=(.+)$/)?.[1]), ...a.gallery.map((p) => p.id)]
        .map((id) => id && spreads.find((s) => s.id === id)?.issue),
    ].filter((n) => typeof n === "number");
    if (!numbers.length) return undefined;
    const first = Math.min(...numbers);
    return issues.find((i) => i.issue === first);
  }
  // Sources beyond the comic. The company's site is the in-world record, so a
  // wiki article about a benefit or a lab can cite the page that describes it.
  const sourceMap = JSON.parse(fs.readFileSync(path.join(repo, "content/wiki/sources.json"), "utf8"));
  const sourcesFor = (id) => (sourceMap.articles[id] || []).map((s) => {
    const site = sourceMap.sites[s.site];
    if (!site) throw new Error(`${id} cites unknown source site "${s.site}"`);
    return { kind: s.site === "hero-corp" ? "hero-corp" : "external", title: s.title, url: site.url + s.path, site: site.name };
  });
  const articles = records.map(article).map((a) => ({ ...a, ...(sourcesFor(a.id).length ? { sources: sourcesFor(a.id) } : {}) }));
  const articleIds = articles.map((a) => a.category + "/" + a.id);
  if (new Set(articleIds).size !== articleIds.length)
    throw new Error("Duplicate article identity");
  // Two articles may share a name on purpose. Hell Gate was the doorway and
  // the affair named after it until December 4, 2026: the place kept the plain
  // name everywhere and the event carried "(Event)" in lists and on its own
  // page (creator, September 26, 2026), so a list never showed the same title
  // twice. The pair is one article now (Hell Hole); the rule stays for the next.
  const QUALIFIERS = { events: "Event" };
  const byName = new Map();
  for (const a of articles) byName.set(a.name, (byName.get(a.name) || 0) + 1);
  for (const a of articles) {
    if (byName.get(a.name) >= 2 && QUALIFIERS[a.category]) a.qualifier = QUALIFIERS[a.category];
  }
  for (const [name, count] of byName) {
    if (count < 2) continue;
    const plain = articles.filter((a) => a.name === name && !a.qualifier);
    if (plain.length > 1) throw new Error(`"${name}" is shared by ${plain.map((a) => a.route).join(" and ")} with no qualifier`);
  }
  // A quote cites the issue it is spoken in. Resolving the slug against the
  // compiled issues means a renamed or unselected issue fails the build instead
  // of shipping a dead citation.
  for (const a of articles) {
    for (const panel of a.gallery) {
      if (panel.section && !a.blocks.some(b => b.type === "heading" && b.id === panel.section))
        throw new Error(`${a.route} places artwork beside unknown section "${panel.section}"`);
      // Fail as loudly as an unknown section does: a silently dropped Side
      // value would float the panel right with no hint the cell was ignored.
      if (panel.side && panel.side !== "left" && panel.side !== "right")
        throw new Error(`${a.route} places artwork on unknown side "${panel.side}"`);
    }
    if (a.quote?.issueSlug) {
      const issue = articles.find(
        (i) => i.category === "issues" && i.id === a.quote.issueSlug
      );
      if (!issue)
        throw new Error(`${a.route} quotes unknown issue "${a.quote.issueSlug}"`);
      delete a.quote.issueSlug;
      a.quote.issue = {
        name: issue.name,
        number: issue.issue,
        volume: issue.volume,
        route: issue.route,
      };
    }
    // The infobox web: affiliations and the people the subject works with,
    // each a slug that must name an article in this build, or the build fails.
    const link = (slug) => { const t = articles.find((x) => x.id === slug && x.category !== "issues"); if (!t) throw new Error(`${a.route} names unknown article "${slug}"`); return { name: t.name, route: t.route }; };
    a.affiliations = a.affiliationSlugs.map(link); a.worksWith = a.worksWithSlugs.map(link);
    delete a.affiliationSlugs; delete a.worksWithSlugs;
    // First appearance: the earliest issue the article cites, through either a
    // spread citation or a link to an issue guide, so every article that
    // touches the comic gets one without an editor keeping a field in step
    // with the citations. An issue guide is its own first appearance. Only
    // world-background articles (America) cite nothing and carry none.
    const issue = firstIssue(a, articles, spreads);
    delete a.firstAppearanceSlug;
    if (issue)
      a.firstAppearance = { number: issue.issue, name: issue.name, route: issue.route };
  }
  return {
    review,
    articles,
    spreads: review ? spreads : spreads.filter(releasedSpread),
    /** Wiki links whose target is not in this build (their href was dropped). */
    unresolved,
  };
}
/**
 * A snapshot may not ship a link that lost its target: the adapter drops the
 * href and the words read fine and go nowhere. `prepare-release.mjs` calls this
 * before writing, so an unregistered article fails the cut instead of CI
 * passing it (finding W3, October 10, 2026).
 */
export function refuseUnresolved(content) {
  const unresolved = content.unresolved ?? [];
  if (unresolved.length === 0) return;
  throw new Error(`${unresolved.length} unresolved wiki link(s); register the target article before cutting the snapshot:\n  ${unresolved.join("\n  ")}`);
}

/**
 * What the shelf and the reader need of the wiki, and nothing else: the
 * spreads, and each issue guide's name, number, route and lead line. The
 * whole wiki carries every article's body (35 kB gzipped on staging, growing
 * with every article), and neither the shelf nor the reader shows one.
 */
export function readerContent(content) {
  return {
    review: content.review,
    spreads: content.spreads,
    issues: content.articles
      .filter((a) => a.category === "issues")
      .sort((a, b) => (a.issue || 0) - (b.issue || 0))
      .map((a) => ({ id: a.id, name: a.name, route: a.route, issue: a.issue, lead: leadText(a) })),
  };
}
/** The two modules the app imports: the whole wiki, and the reader's slice of it. */
const modules = { "virtual:ndg-wiki": "\0ndg-wiki", "virtual:ndg-reader": "\0ndg-reader" };
export function wikiContentPlugin() {
  let review = false;
  // A build compiles once for both modules; the dev server compiles on every
  // load, as before, so an edit to any watched file shows.
  let compiled = null;
  return {
    name: "ndg-editorial-wiki",
    configResolved(config) {
      review = config.command === "serve";
    },
    buildStart() {
      compiled = null;
    },
    resolveId(id) {
      return modules[id];
    },
    load(id) {
      if (!Object.values(modules).includes(id)) return;
      if (review)
        for (const file of sources)
          this.addWatchFile(path.join(wikiRoot, file));
      this.addWatchFile(path.join(channelDir, "release.json"));
      this.addWatchFile(path.join(repo, "content/wiki/spreads.json"));
      this.addWatchFile(path.join(channelDir, "published.json"));
      if (review) this.addWatchFile(selection);
      if (!compiled || review) {
        const content = compileContent({ review });
        const hostedSlots = JSON.parse(
          fs.readFileSync(path.join(repo, "content/wiki/hosted-art.json"), "utf8")
        ).slots;
        compiled = { ...content, spreads: numberPages(content.spreads, hostedSlots) };
      }
      const value = id === "\0ndg-reader" ? readerContent(compiled) : compiled;
      return `export default ${JSON.stringify(value)}`;
    },
    handleHotUpdate(ctx) {
      if (
        ctx.file.startsWith(wikiRoot) ||
        ctx.file === path.join(channelDir, "release.json")
      ) {
        for (const resolved of Object.values(modules)) {
          const mod = ctx.server.moduleGraph.getModuleById(resolved);
          if (mod) ctx.server.moduleGraph.invalidateModule(mod);
        }
        ctx.server.ws.send({ type: "full-reload" });
        return [];
      }
    },
  };
}
