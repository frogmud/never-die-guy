import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { hasScrollMemory } from "../../../utils/scroll-memory";
import { Box, Drawer, IconButton, Typography, useMediaQuery } from "@mui/material";
import TocIcon from "@mui/icons-material/TocSharp";
import SaveIcon from "@mui/icons-material/SaveSharp";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import { useSavedArticles } from "../saved";
import { TOPBAR_ACTION_ID } from "../../../components/layout/navItems";
import { useIsMobile } from "../../../components/ds/hooks";
import { isInstalled } from "../../../utils/installed";
import { ArticleDock, DOCK_CONTENTS_ID } from "./ArticleDock";
import OpenInNewIcon from "@mui/icons-material/OpenInNewSharp";
import { ArtworkPlaceholder, Button } from "@neverdieguy/ui";
import content from "virtual:ndg-wiki";
import type { Article, Block, Inline } from "../../../../../../content/wiki/types";
import { NO_BREAK, glueMarks, glueTail } from "../../../../../../content/wiki/text.mjs";
import { trackEvent } from "../../../analytics";
import { imageFor, type ArtworkProject } from "../../../../../../content/wiki/assets";
import { tokens } from "../../../theme";
import "./comic-wiki.css";
import { articleArt, artworkFor, galleryArt, hasInAppAssignment, isWikiPanelAllowed } from "./in-app-art";
import { activeSection, articleStructure, hashTargetId, type Heading } from "./article-structure";
import { WikiArticleCard } from "../WikiArticleCard";
import { AUTHOR_CITATION, FROM_ARTICLE, READER_WINDOW, chapterCoverId, isSheetEntry, readsInTab, sheetEntry, collectExternalLinks, collectReferences, collectSources, readerWindowHref, useLetter, type Reference, type SourceEntry } from "./citations";
import { LinkPreview } from "./LinkPreview";
import { ARRIVAL_NOTICE_KEY, BOOKMARKS_KEY, POSITION_KEY, keepPlace } from "./reader-state";
import { WikiImage } from "./WikiImage";
import { EquipmentDetails, equipmentSlots } from "./EquipmentDetails";
import { LightboxOpen, WikiLightbox, useLightboxOpen, type LightboxItem } from "./WikiLightbox";
import { resolveArt } from "./lightbox-step";
import { GALLERY_SIZES, INFOBOX_SIZES, INFOBOX_TALL_SIZES, PANEL_SIZES, PICTURE_FACE_SIZES, PICTURE_TABLE_SIZES, artSrcSet } from "./art-srcset";
import { isPictureTable, pictureRows, picturedSpreads } from "./picture-table";
import { useArtwork } from "./artwork-project";

export { groups } from "./groups";
import { groups, browseCategory, listName } from "./groups";
import { ART_BRIEFS } from "./art-briefs";
// Spread citations are the only prose links into the reader. They read as
// apparatus, not as cross-references, so they render quieter than body links.
const isCitation = (n?: Inline) => !!n?.href?.startsWith("/read?spread=");
const isCitationGap = (n: Inline, prev?: Inline, next?: Inline) =>
  !n.href && /^\s*[·,]\s*$/.test(n.text) && isCitation(prev) && isCitation(next);

/**
 * The one shorthand for "open the comic here": page numbers in square
 * brackets, `[79–80]` for a spread or `[55–86]` for a run. The adapter turns
 * the source's spread citations into page numbers at compile time, so every
 * citation in the wiki reads the same way and the hatnote explains it once.
 */
/** Reference numbers by reader href, set by the article so every citation mark can carry its number. */
const CiteNumbers = createContext<Map<string, number>>(new Map());


export function SpreadCite({ to, text }: { to: string; text: string }) {
  const pages = text.trim();
  const n = useContext(CiteNumbers).get(to);
  // A compact mark, [1], like an encyclopedia's; the pages stay on the link
  // for the hover preview and are listed under References.
  // The mark jumps to its entry under References, which lights up and holds
  // the reader link; the hover card on the mark opens the comic directly.
  return (
    n ? (
      <Link className="spread-cite" to={`#ref-${n}`} data-cite={to} data-pages={pages} aria-label={`Reference ${n}, pages ${pages}`}>
        [{n}]
      </Link>
    ) : (
      <a className="spread-cite" href={readerWindowHref(to)} target={READER_WINDOW} data-cite={to} data-pages={pages} aria-label={`Open the comic at pages ${pages} in its own window`}>
        [{pages}]
      </a>
    )
  );
}

/**
 * References and Sources, the two lists that close an article, in the
 * two-column shape of an encyclopedia's apparatus. References are the
 * article's own citations, one line per cited spread in order of first use,
 * each a shorthand in-house link: the pages open the reader, the caret and
 * letters jump back to where the spread is cited. Sources are the works
 * behind them: the comic itself, then the company's public site as the
 * in-world record, then anything external, which is marked as leaving.
 */
/** Row count for the two-column grid, so entries run down then across. */
const rowsFor = (n: number) => n >= 6 ? { gridTemplateRows: `repeat(${Math.ceil(n / 2)}, auto)` } : undefined;

function ArticleApparatus({ notes, references, sources, external }: { notes: Article['notes']; references: Reference[]; sources: SourceEntry[]; external: SourceEntry[] }) {
  if (!notes.length && !references.length && !sources.length && !external.length) return null;
  return <>
    {notes.length > 0 && <section className="apparatus" id="notes" aria-labelledby="notes-heading">
      <h2 id="notes-heading">Notes</h2>
      <ol className={`apparatus__list apparatus__list--notes${notes.length >= 6 ? ' apparatus__list--columns' : ''}`} style={rowsFor(notes.length)}>
        {notes.map((note, i) => <li key={note.id} id={`note-${note.id}`} tabIndex={-1}>
          <span className="apparatus__back"><a href={`#noteref-${note.id}`} aria-label="Jump up to the note mark">^</a></span>
          <span className="sr-only">{useLetter(i)}. </span>
          <InlineContent items={note.content} />
        </li>)}
      </ol>
    </section>}
    {references.length > 0 && <section className="apparatus" id="references" aria-labelledby="references-heading">
      <h2 id="references-heading">References</h2>
      <p className="apparatus__note">Bracketed numbers in the text open the comic at these pages of the digital edition.</p>
      <ol className={`apparatus__list${references.length >= 6 ? ' apparatus__list--columns' : ''}`} style={rowsFor(references.length)}>
        {references.map(ref => <li key={ref.href} id={`ref-${ref.n}`} tabIndex={-1}>
          <span className="apparatus__back">
            {ref.uses === 1
              ? <a href={`#cite-${ref.n}-1`} aria-label="Jump up to the citation">^</a>
              : Array.from({ length: ref.uses }, (_, i) => <a key={i} href={`#cite-${ref.n}-${i + 1}`} aria-label={`Jump up to citation ${useLetter(i)}`}><i>{useLetter(i)}</i></a>)}
          </span>
          <a href={readerWindowHref(ref.href)} target={READER_WINDOW} data-cite={ref.href} data-pages={ref.pages} aria-label={`Open the comic at ${ref.issue ? `issue ${ref.issue}, ` : ''}pages ${ref.pages} in its own window`}>pp. {ref.pages}</a>
          {ref.issue && <span className="apparatus__meta">, Issue {ref.issue}{ref.issueName ? `, ${ref.issueName}` : ''}.</span>}
        </li>)}
      </ol>
    </section>}
    {sources.length > 0 && <section className="apparatus" id="sources" aria-labelledby="sources-heading">
      <h2 id="sources-heading">Sources</h2>
      <ul className={`apparatus__list apparatus__list--sources${sources.length >= 6 ? ' apparatus__list--columns' : ''}`} style={rowsFor(sources.length)}>
        {sources.map((src, i) => <li key={i}>{AUTHOR_CITATION} {src.kind === 'comic'
          ? <a href={readerWindowHref(src.url)} target={READER_WINDOW} data-cite={src.url} aria-label={`Open ${src.title} in the reader's own window`}><cite>{src.title}</cite></a>
          : <Link to={src.url}><cite>{src.title}</cite></Link>}. {src.detail}.</li>)}
      </ul>
    </section>}
    {external.length > 0 && <section className="apparatus" id="external-links" aria-labelledby="external-heading">
      <h2 id="external-heading">External links</h2>
      <ul className={`apparatus__list apparatus__list--sources${external.length >= 6 ? ' apparatus__list--columns' : ''}`} style={rowsFor(external.length)}>
        {external.map((src, i) => <li key={i}><a href={src.url} target="_blank" rel="noopener noreferrer" className="external">{src.title}<OpenInNewIcon className="external__icon" aria-hidden="true" /></a> <span className="apparatus__meta">at {src.site}</span></li>)}
      </ul>
    </section>}
  </>;
}
/**
 * Widow control happens here, at render: the two words before every mark and
 * the last two of the run are tied with no-break spaces (`glueMarks`), so a
 * paragraph never ends on a mark with one word beside it. The snapshots and
 * the summaries keep plain text.
 */
function InlineContent({ items: source }: { items: Inline[] }) {
  const items = glueMarks(source);
  const runs: { citation: boolean; nodes: Inline[] }[] = [];
  items.forEach((n, i) => {
    const citation =
      isCitation(n) || isCitationGap(n, items[i - 1], items[i + 1]);
    const last = runs[runs.length - 1];
    if (last?.citation === citation) last.nodes.push(n);
    else runs.push({ citation, nodes: [n] });
  });
  return (
    <>
      {runs.map((run, r) => {
        const nodes = run.nodes.map((n, i) => {
          let child: ReactNode = n.text;
          if (n.style === "strong") child = <strong>{child}</strong>;
          if (n.style === "em") child = <em>{child}</em>;
          if (n.style === "code") child = <code>{child}</code>;
          if (isCitation(n)) return <SpreadCite key={i} to={n.href!} text={n.text} />;
          // Between two marks the separator is the brackets themselves: [1][2].
          if (run.citation && !n.href && !n.note) return null;
          if (n.note) return <sup key={i} className="note-mark"><a href={`#note-${n.note}`} data-note={n.note} aria-label={`Note ${n.text}`}>[{n.text}]</a></sup>;
          return n.href ? (
            <Link key={i} to={n.href}>
              {child}
            </Link>
          ) : (
            <span key={i}>{child}</span>
          );
        });
        return run.citation ? (
          <span className="spread-cites" key={r}>
            {nodes}
          </span>
        ) : (
          <span key={r}>{nodes}</span>
        );
      })}
    </>
  );
}
/** "2026-09-20" -> "September 20, 2026"; anything else passes through. */
function readableDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}
/** "volume-1-through-issue-7" -> "Volume 1, through Issue 7" */
function readableScope(scope?: string): string | undefined {
  if (!scope) return undefined;
  const m = scope.match(/^volume-(\d+)(?:-through-issue-(\d+))?$/);
  if (!m) return scope.replace(/-/g, " ");
  return m[2] ? `Volume ${m[1]}, through Issue ${m[2]}` : `Volume ${m[1]}`;
}

/**
 * The article infobox. Standing facts about the subject, pulled from
 * frontmatter, so the prose never has to restate them.
 */
export function ArticleInfobox({
  article,
  portrait,
  portraitWidth,
  portraitHeight,
  portraitFull,
  portraitFullWidth,
  caption,
}: {
  article: Article;
  portrait?: string;
  /**
   * The portrait's shown size and its full tier; only for the wiki's own file. The size reserves
   * the picture's box before the file lands, so the rows under it never move.
   */
  portraitWidth?: number;
  portraitHeight?: number;
  portraitFull?: string;
  portraitFullWidth?: number;
  caption?: string;
}) {
  const rows: [string, ReactNode][] = [
    ["Category", groups[article.category] || article.category],
  ];
  if (article.aliases.length)
    rows.push(["Also known as", article.aliases.join(", ")]);
  // The relationship web lives here now, as two rows of links, rather than
  // as a section of one-line entries; the prose carries the rest.
  const links = (items: { name: string; route: string; qualifier?: string }[]) => items.map((item, i) => <span key={item.route}>{i > 0 && ", "}<Link to={item.route}>{listName(item)}</Link></span>);
  if (article.affiliations.length) rows.push(["Affiliation", <>{links(article.affiliations)}</>]);
  if (article.worksWith.length) rows.push(["Works with", <>{links(article.worksWith)}</>]);
  const [rowsBefore, rowsAfter] = [rows, [] as [string, ReactNode][]];
  if (article.category === "issues") {
    if (article.issue) rowsBefore.push(["Issue", `Issue ${article.issue}`]);
  } else if (article.firstAppearance) {
    const first = article.firstAppearance;
    rowsAfter.push(["First appears", <Link to={first.route}>Issue {first.number}</Link>]);
  }
  const scope = readableScope(article.spoilerScope);
  if (scope) rowsAfter.push(["Covers", scope]);
  const [statusShown, setStatusShown] = useState(false);
  const openArt = useLightboxOpen();
  // One portrait on every screen (creator, December 6, 2026): a phone shows
  // the file the desktop shows, whole. A picture taller than it is wide says
  // so, and the phone's stylesheet gives it the desktop's size on the same
  // white paper instead of filling the 4:3 box with a crop of it. An issue's
  // cover has its own rule there (its shape, capped at 240 tall).
  const tall = article.category !== "issues" && !!portraitWidth && !!portraitHeight && portraitHeight > portraitWidth;

  return (
    <aside className={article.category === "issues" ? "infobox infobox--issue" : "infobox"} aria-label={`About ${article.name}`}>
      <p className="infobox__name">{article.name}</p>
      <div className="infobox__media" data-tall={tall || undefined}>
        {portrait ? (
          <button type="button" className="artwork-open" onClick={() => openArt(portrait)} aria-label={`View artwork: ${article.name}`}>
            <WikiImage src={portrait} alt={article.name} width={portraitWidth} height={portraitHeight} fallbackRatio="1 / 1" priority
              srcSet={artSrcSet(portrait, portraitWidth, portraitFull, portraitFullWidth)} sizes={tall ? INFOBOX_TALL_SIZES : INFOBOX_SIZES} />
          </button>
        ) : ART_BRIEFS[`${article.category}:${article.id}`] ? (
          <div className="infobox__placeholder infobox__placeholder--brief">
            {/* No cover yet, on purpose: the brief says what the cover should be. */}
            <p>{ART_BRIEFS[`${article.category}:${article.id}`]}</p>
          </div>
        ) : article.issue ? (
          <div className="infobox__placeholder" aria-hidden="true">
            {String(article.issue).padStart(2, "0")}
          </div>
        ) : (
          // No finished art for this article yet: the placeholder names what fills it.
          <ArtworkPlaceholder eyebrow="Volume 1" label={article.name} />
        )}
      </div>
      {portrait && caption && <p className="infobox__caption">{caption}</p>}
      <dl className="infobox__rows">
        {[...rowsBefore, ...rowsAfter].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
        {/* The fandom pattern: the value is the spoiler, so the row shows a
            bracketed text link until the reader asks, and the same link puts
            it away again. No button chrome, nothing under it. */}
        {article.status && (
          <div className="infobox__status">
            <dt>Status</dt>
            <dd>
              {statusShown && <span>{article.status.value}</span>}
              <button
                type="button"
                className="infobox__status-toggle"
                aria-expanded={statusShown}
                onClick={() => setStatusShown((shown) => !shown)}
              >
                [{statusShown ? "Hide" : "Show"} status]
              </button>
            </dd>
          </div>
        )}
      </dl>
    </aside>
  );
}

/**
 * Blocks in reading order, with consecutive list items grouped into one list
 * so the stylesheet's item-to-item and list-to-prose gaps have a real list to
 * attach to. Everything else passes straight through renderBlock; the count of
 * returned nodes is what EquipmentDetails matches against its slots.
 */
function renderBlocks(blocks: Block[], section?: string) {
  const out: ReactNode[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== "list-item") { out.push(renderBlock(b, i, section)); continue; }
    const items: Block[] = [];
    while (i < blocks.length && blocks[i].type === "list-item") items.push(blocks[i++]);
    i--;
    out.push(<ul key={`list-${i}`}>{items.map((item, j) => item.type === "list-item" && <li key={j}><InlineContent items={item.content} /></li>)}</ul>);
  }
  return out;
}

/**
 * The hatnote under a section heading: the article or articles the section
 * summarises, as Wikipedia prints "Main article". A route the build does not
 * hold (the production snapshot, a retired article) prints nothing.
 */
function Hatnote({ routes, from }: { routes?: string[]; from: string }) {
  const targets = (routes || []).filter(route => route !== from).flatMap(route => content.articles.find(a => a.route === route) || []);
  if (!targets.length) return null;
  return (
    <p className="article-hatnote">
      {targets.length > 1 ? "Main articles" : "Main article"}:{" "}
      {targets.map((target, i) => (
        <span key={target.route}>
          {i > 0 && (i === targets.length - 1 ? " and " : ", ")}
          <Link to={target.route}>{listName(target)}</Link>
        </span>
      ))}
    </p>
  );
}

/** `section` is the heading the block sits under; a table takes its accessible name from it. */
function renderBlock(b: Block, i: number, section?: string) {
  if (b.type === "heading")
    return b.level === 4 ? (
      <h4 id={b.id} key={i}>{b.text}</h4>
    ) : b.level === 3 ? (
      <h3 id={b.id} key={i}>
        {b.text}
      </h3>
    ) : (
      <h2 id={b.id} key={i}>
        {b.text}
      </h2>
    );
  if (b.type === "table") {
    if (isPictureTable(b)) return <PictureTable block={b} name={section ? `${section} table` : "Picture table"} key={i} />;
    // Two columns, a name or an issue and what it means, is an editorial
    // table: read at the article's scale, the first column its own width,
    // stacked rows on a phone, no scroll region and no focus stop. Wider
    // tables keep the scrolling reference surface. Both name themselves
    // after their section, and the roles are explicit so the phone's
    // display changes keep the table for assistive tech.
    const editorial = (b.rows[0]?.length ?? 0) <= 2;
    const name = section ? `${section} table` : "Reference table";
    const table = (
      <table role="table">
        <caption className="sr-only">{name}</caption>
        <thead role="rowgroup">
          <tr role="row">
            {b.rows[0]?.map((c, j) => (
              <th key={j} scope="col" role="columnheader">
                <InlineContent items={c} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {b.rows.slice(1).map((row, j) => (
            <tr key={j} role="row">
              {row.map((c, k) => (
                <td key={k} role="cell">
                  <InlineContent items={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
    return editorial ? (
      <div className="wiki-table wiki-table--editorial" key={i}>{table}</div>
    ) : (
      <div className="wiki-table" tabIndex={0} role="region" aria-label={`${name}, scrolls sideways`} key={i}>{table}</div>
    );
  }
  if (b.type === "list-item")
    return (
      <ul key={i}>
        <li>
          <InlineContent items={b.content} />
        </li>
      </ul>
    );
  return (
    <p key={i}>
      <InlineContent items={b.content} />
    </p>
  );
}

/** The article a picture table draws its rows' pictures from, with the CMS project that can override one. */
const PictureSource = createContext<{ article: Article; project: ArtworkProject } | null>(null);

/**
 * A picture table (picture-table.ts): each row is a picture and what it
 * shows. A row that cites a spread draws the article's own crop of it, a
 * button into the lightbox like any figure, and closes with the citation. A
 * row that links an article draws that article's picture, a traveler's
 * headshot or a subject's lead, as a link to it; the name beside it is the
 * link a keyboard and a screen reader get. With three cells after the picture
 * the first names who, with their headshot where the wiki has one, the second
 * is the row's title and the rest its description; with two, a title and a
 * description. A table of headshots alone takes a narrow picture column. It
 * is a real table, its header kept for assistive tech, and the roles are
 * explicit because the stylesheet lays the rows out as grids.
 */
function PictureTable({ block, name }: { block: Extract<Block, { type: "table" }>; name: string }) {
  const source = useContext(PictureSource);
  const openArt = useLightboxOpen();
  const [, ...head] = block.rows[0];
  const rows = pictureRows(block).map(row => ({ ...row, linked: row.subject ? content.articles.find(a => a.route === row.subject) : undefined }));
  const faces = rows.every(row => row.linked?.category === "travelers");
  return (
    <div className={`wiki-table wiki-table--pictures${faces ? " wiki-table--faces" : ""}`}>
      <table role="table">
        <caption className="sr-only">{name}</caption>
        <thead role="rowgroup" className="sr-only">
          <tr role="row">
            <th scope="col" role="columnheader">Picture</th>
            {head.map((c, j) => <th key={j} scope="col" role="columnheader"><InlineContent items={c} /></th>)}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row, j) => {
            const panel = source && row.spread ? source.article.gallery.find(g => g.id === row.spread) : undefined;
            const selected = source && row.spread ? galleryArt(source.article.category, source.article.id, row.spread) : undefined;
            const image = source && panel ? panelImage(source.article, panel, source.project) : selected?.image;
            const own = image === selected?.image;
            const caption = (own && selected?.caption) || panel?.caption || plainCell(row.cells[1] ?? row.cells[0] ?? []);
            // Three cells: who, title, text. Two: title, text. One: text.
            const role = (k: number) => ["who", "title", "text"][Math.min(k + Math.max(0, 3 - row.cells.length), 2)];
            const who = role(0) === "who" ? row.cells[0]?.find(n => n.href?.startsWith("/wiki/")) : undefined;
            const subject = who && content.articles.find(a => a.route === who.href!.split("#")[0]);
            const face = subject && source && artworkFor(source.project, subject.category, subject.id, "thumbnail");
            return (
              <tr role="row" key={j}>
                <td role="cell" className="picture-row__art">
                  {row.linked ? <SubjectPicture article={row.linked} project={source?.project} faces={faces} />
                  : image ? <button type="button" className="artwork-open" onClick={() => openArt(image)} aria-label={`Enlarge artwork: ${caption}`}>
                    <WikiImage src={image} alt={caption}
                      width={own ? selected?.width : undefined} height={own ? selected?.height : undefined}
                      srcSet={own ? artSrcSet(image, selected?.width, selected?.full, selected?.fullWidth) : undefined}
                      sizes={PICTURE_TABLE_SIZES} />
                  </button> : <ArtworkPlaceholder eyebrow="Volume 1" label={row.cite ? `${row.cite.text.includes("–") ? "Pages" : "Page"} ${row.cite.text}` : "Picture"} />}
                </td>
                {row.cells.map((c, k) => (
                  <td role="cell" key={k} className={`picture-row__${role(k)}`}>
                    {k === 0 && face && <img className="picture-row__face" src={face} alt="" width={32} height={32} loading="lazy" decoding="async" />}
                    <span><InlineContent items={c} /></span>
                    {k === row.cells.length - 1 && row.cite && <>{NO_BREAK}<span className="spread-cites"><SpreadCite to={row.cite.href!} text={row.cite.text} /></span></>}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The picture of a row that shows another article: a traveler's square
 * headshot, anyone else's lead. It links to the article, out of the tab
 * order and hidden from assistive tech, since the row's own words carry the
 * same link by name.
 */
function SubjectPicture({ article, project, faces }: { article: Article; project?: ArtworkProject; faces: boolean }) {
  const use = article.category === "travelers" ? "thumbnail" : "portrait";
  const art = articleArt(article.category, article.id);
  const image = project ? artworkFor(project, article.category, article.id, use) : art?.[use];
  if (!image) return <ArtworkPlaceholder eyebrow="Volume 1" label={article.name} />;
  const lead = use === "portrait" && art && image === art.portrait && "portraitWidth" in art ? art : undefined;
  return (
    <Link className="picture-row__link" to={article.route} tabIndex={-1} aria-hidden="true">
      <WikiImage src={image} alt="" fallbackRatio={use === "thumbnail" ? "1 / 1" : "4 / 3"}
        width={lead?.portraitWidth} height={lead?.portraitHeight}
        srcSet={lead ? artSrcSet(image, lead.portraitWidth, lead.portraitFull, lead.portraitFullWidth) : undefined}
        sizes={faces ? PICTURE_FACE_SIZES : PICTURE_TABLE_SIZES} />
    </Link>
  );
}
const plainCell = (cell: Inline[]) => cell.map(n => n.text).join("");

/**
 * The subject's own line, set between the opening section and the one that
 * follows it. A character with nothing worth quoting yet renders no slot at
 * all - an empty frame reads as a missing asset rather than as a character who
 * has not said the right thing yet.
 */
function ArticleQuote({ article }: { article: Article }) {
  const quote = article.quote;
  if (!quote) return null;
  const { source, issue } = quote;
  // "Vol. 1 Issue 7" rather than the issue's title: the citation is a location,
  // and the title of an issue named after this very line would say it twice.
  const citation = issue && [
    issue.volume ? `Vol. ${issue.volume}` : "",
    issue.number ? `Issue ${issue.number}` : issue.name,
  ].filter(Boolean).join(" ");
  return (
    <figure className="article-quote">
      <blockquote>{quote.text}</blockquote>
      {(source || issue) && (
        <figcaption>
          {source}
          {source && issue && " · "}
          {issue && <Link to={issue.route}>{citation}</Link>}
        </figcaption>
      )}
    </figure>
  );
}

/** Categories whose articles have a subject that can speak. */
const QUOTED_CATEGORIES = ["travelers", "characters"];

/**
 * Two image references name the same picture when their stems match once the
 * export suffixes are stripped: `waivers.webp`, `waivers-thumb.webp` and
 * `waivers@2x.png` are one drawing. A CMS override is a data or blob URL and
 * only ever equals itself.
 */
export function sameArt(a?: string | false | null, b?: string | false | null): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const stem = (u: string) => u.split(/[?#]/)[0].replace(/^.*\//, "").replace(/\.[a-z0-9]+$/i, "").replace(/(-thumb|-small|-large|-full|@\dx)$/i, "");
  return !a.startsWith("data:") && !a.startsWith("blob:") && stem(a) === stem(b);
}

/** The picture a gallery panel would draw, resolved the way ArticlePanel resolves it. */
function panelImage(article: Article, panel: Article['gallery'][number], project: ArtworkProject): string | undefined {
  const slot = `gallery:${article.category}:${article.id}:${panel.id}`;
  const localImage = !hasInAppAssignment(slot) && imageFor(project, slot);
  return localImage || galleryArt(article.category, article.id, panel.id)?.image;
}

function ArticlePanel({ article, panel, project, inline = false, first = false }: {
  article: Article;
  panel: Article['gallery'][number];
  project: ArtworkProject;
  inline?: boolean;
  first?: boolean;
}) {
  const openArt = useLightboxOpen();
  if (!isWikiPanelAllowed(panel.id)) return null;
  const slot = `gallery:${article.category}:${article.id}:${panel.id}`;
  const localImage = !hasInAppAssignment(slot) && imageFor(project, slot);
  const selected = galleryArt(article.category, article.id, panel.id);
  const image = localImage || selected?.image;
  const caption = localImage ? panel.caption : selected?.caption || panel.caption;
  // A panel whose spread is not finished yet shows the placeholder naming its pages, inline or in
  // the gallery (creator, October 23, 2026): the wiki draws from finished spreads only.
  return <figure className={inline ? `article-panel article-panel--${panel.side || 'right'}` : undefined} id={`artwork-${panel.id}`}>
    {first && <span id="comic-gallery" className="artwork-anchor" />}
    {image ? <button type="button" className="artwork-open" onClick={() => openArt(image)} aria-label={`Enlarge artwork: ${caption}`}>
      <WikiImage src={image} alt={caption}
        width={localImage ? undefined : selected?.width}
        height={localImage ? undefined : selected?.height}
        srcSet={localImage ? undefined : artSrcSet(image, selected?.width, selected?.full, selected?.fullWidth)}
        sizes={inline ? PANEL_SIZES : GALLERY_SIZES} />
    </button> : <ArtworkPlaceholder eyebrow="Volume 1" label={panel.cite ? `${panel.cite.includes('–') ? 'Pages' : 'Page'} ${panel.cite}` : panel.id} />}
    <figcaption>{panel.cite ? glueTail(caption) : caption}{panel.cite && <>{NO_BREAK}<span className="spread-cites"><SpreadCite to={`/read?spread=${panel.id}`} text={panel.cite} /></span></>}</figcaption>
  </figure>;
}

/** The pages a spread prints, the way a citation writes them: "79–80" or "12". */
const pageRange = (spread: { page: number; pages: 1 | 2 }) => spread.pages === 2 ? `${spread.page}–${spread.page + 1}` : String(spread.page);

type ContentsApparatus = { notes: boolean; references: boolean; sources: boolean; external: boolean };
type ContentsProps = { headings: Heading[]; gallery: boolean; keepReading?: Heading; apparatus: ContentsApparatus };

/** The contents list itself, shared by the rail's block and the phone's sheet. `active` marks where the reader is. */
function ContentsLinks({ headings, gallery, keepReading, apparatus, active, onPick }: ContentsProps & { active?: string; onPick?: (id: string, event: React.MouseEvent) => void }) {
  const groups: { heading: Heading; children: Heading[] }[] = [];
  for (const heading of headings) {
    if (heading.level === 2 || !groups.length) groups.push({ heading, children: [] });
    else groups[groups.length - 1].children.push(heading);
  }
  const link = (id: string, text: string, className?: string) =>
    <a key={id} href={`#${id}`} className={className} aria-current={active === id ? 'location' : undefined} onClick={onPick && (event => onPick(id, event))}>{text}</a>;
  return <nav aria-label="Article contents">
    {groups.map(({ heading, children }) => <div key={heading.id}>
      {link(heading.id, heading.text)}
      {children.length > 0 && <div className="contents-subsections">{children.map(child => link(child.id, child.text, `subheading subheading--${child.level}`))}</div>}
    </div>)}
    {gallery && link('comic-gallery', 'Comic artwork')}
    {keepReading && link(keepReading.id, keepReading.text)}
    {apparatus.notes && link('notes', 'Notes')}
    {apparatus.references && link('references', 'References')}
    {apparatus.sources && link('sources', 'Sources')}
    {apparatus.external && link('external-links', 'External links')}
  </nav>;
}

const hasContents = ({ headings, gallery, keepReading, apparatus }: ContentsProps) => headings.length > 0 || gallery || !!keepReading || apparatus.references;

function ArticleContents(props: ContentsProps) {
  const wide = useMediaQuery('(min-width: 801px)');
  if (!hasContents(props)) return null;
  return <details open={wide} className="article-contents">
    <summary>Contents</summary>
    <ContentsLinks {...props} />
  </details>;
}

/**
 * Contents from any depth of a phone article (November 14, 2026). The rail's
 * block sits under the infobox at the top of the page, so three screens down
 * the only way to another section was the scroll back up. The phone's top bar
 * keeps a place at its right edge (`TOPBAR_ACTION_ID`); an article puts its
 * Contents button there, and the button opens the same list as a sheet with
 * the section being read marked. The four tabs stay where they are: no second
 * bar. Like the citation sheet, the sheet is a history entry, so Back closes
 * it, and a chosen heading takes that entry for itself.
 */
function PhoneContents(props: ContentsProps) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // The bar exists only at the shell's phone width, so the place is looked
  // up again whenever that width is crossed (a turned phone, a resized window).
  const phone = useIsMobile();
  // Installed, the article has a bar of its own at its foot and Contents is one of its four (ArticleDock).
  const dock = phone && isInstalled();
  useEffect(() => { setSlot(phone ? document.getElementById(dock ? DOCK_CONTENTS_ID : TOPBAR_ACTION_ID) : null); }, [phone, dock]);
  const [open, setOpen] = useState<{ active?: string } | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    if (!open) return;
    const back = () => setOpen(null);
    window.addEventListener('popstate', back);
    // A long list opens with the marked row in sight.
    const frame = requestAnimationFrame(() => {
      const row = document.querySelector<HTMLElement>('.contents-sheet nav [aria-current]');
      const list = row?.closest('nav');
      if (row && list) list.scrollTop = row.offsetTop - list.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
    });
    return () => { window.removeEventListener('popstate', back); cancelAnimationFrame(frame); };
  }, [open]);
  if (!slot || !hasContents(props)) return null;
  const show = () => {
    // Where the reader is, measured once as the sheet opens: the last
    // heading that has passed under the header.
    const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const { headings, gallery, keepReading, apparatus } = props;
    const ids = [...headings.map(h => h.id), gallery && 'comic-gallery', keepReading?.id, apparatus.notes && 'notes', apparatus.references && 'references', apparatus.sources && 'sources', apparatus.external && 'external-links'];
    const tops = ids.flatMap(id => { const node = id ? document.getElementById(id) : null; return node && id ? [{ id, top: node.getBoundingClientRect().top }] : []; }).sort((x, y) => x.top - y.top);
    if (!isSheetEntry(window.history.state)) { try { window.history.pushState(sheetEntry(window.history.state), ''); } catch { /* no entry: Close still closes */ } }
    const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    setOpen({ active: activeSection(tops, Math.max(line, CONTENTS_LINE), atEnd) });
  };
  const close = () => { if (isSheetEntry(window.history.state)) window.history.back(); else setOpen(null); };
  const pick = (id: string, event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOpen(null);
    navigate({ hash: `#${id}` }, { replace: isSheetEntry(window.history.state) });
  };
  return <>
    {createPortal(
      dock
        ? <button type="button" className="article-dock__button" aria-label="Article contents" aria-haspopup="dialog" aria-expanded={!!open} onClick={show}><TocIcon aria-hidden="true" /><span>Contents</span></button>
        : <IconButton aria-label="Article contents" aria-haspopup="dialog" aria-expanded={!!open} onClick={show} sx={{ color: tokens.colors.text.primary }}><TocIcon /></IconButton>,
      slot,
    )}
    <Drawer anchor="bottom" open={!!open} onClose={close} slotProps={{ paper: { className: 'cite-sheet contents-sheet', role: 'dialog', 'aria-label': 'Article contents' } as object }}>
      <div className="contents-sheet__head">
        <p className="cite-sheet__title">Contents</p>
        <Button variant="outlined" onClick={close}>Close</Button>
      </div>
      <ContentsLinks {...props} active={open?.active} onPick={pick} />
    </Drawer>
  </>;
}

/** A heading counts as reached once it is within this far of the top: under the 56px bar with room for its own line. */
const CONTENTS_LINE = 96;

const KNOWN_ROUTES: ReadonlySet<string> = new Set(content.articles.map(a => a.route));

export function ComicArticle({ article }: { article: Article }) {
  const artwork = useArtwork(content.review);
  const location = useLocation();
  const arrivedBy = useNavigationType();
  useEffect(() => {
    // Back and Forward return to where the reader was (ScrollMemory): the
    // sentence a citation mark was tapped in, not the top of the article.
    if (arrivedBy === 'POP' && hasScrollMemory(location)) return;
    if (location.hash)
      requestAnimationFrame(() => {
        const target = document.getElementById(hashTargetId(location.hash));
        if (!target) return;
        target.scrollIntoView();
        // A citation mark lands on its entry: focus moves there too, so the
        // keyboard and a screen reader arrive with the eye.
        if (target.matches('.apparatus__list li')) target.focus({ preventScroll: true });
      });
    else if (arrivedBy !== 'POP') window.scrollTo(0, 0);
  }, [location]);
  const { saved: savedRoutes, toggle: toggleSave } = useSavedArticles(KNOWN_ROUTES);
  const isSaved = savedRoutes.includes(article.route);
  const dockUp = useIsMobile() && isInstalled();
  const selectedArt = articleArt(article.category, article.id);
  const portrait = artworkFor(artwork.project, article.category, article.id, 'portrait');
  // The cover is the infobox's. A panel that would draw the same picture, in
  // the body or the closing gallery, whatever export or override it comes
  // from, is left out rather than shown twice.
  // A picture table draws its rows' panels itself, so they are not floated
  // or shown again in the closing gallery.
  const pictured = picturedSpreads(article.blocks);
  const { passages, leadId, headings, gallery, related, lede, notes, keepReading } = articleStructure({
    ...article, gallery: article.gallery.filter(panel => isWikiPanelAllowed(panel.id) && !pictured.includes(panel.id) && !sameArt(portrait, panelImage(article, panel, artwork.project))),
  });
  const tablePanels = pictured.flatMap(id => article.gallery.filter(panel => panel.id === id && isWikiPanelAllowed(id) && !sameArt(portrait, panelImage(article, panel, artwork.project))).slice(0, 1));
  const pictureSource = useMemo(() => ({ article, project: artwork.project }), [article, artwork.project]);
  const customPortrait = !hasInAppAssignment(`portrait:${article.category}:${article.id}`) && imageFor(artwork.project, `portrait:${article.category}:${article.id}`);
  // The portrait's sizes and its full tier belong to the wiki's own file the same way.
  const ownPortrait = !!selectedArt && portrait === selectedArt.portrait;
  const portraitSizes: { width?: number; height?: number; full?: string; fullWidth?: number; fullHeight?: number } =
    selectedArt && portrait === selectedArt.portrait && 'portraitWidth' in selectedArt
      ? { width: selectedArt.portraitWidth, height: selectedArt.portraitHeight, full: selectedArt.portraitFull, fullWidth: selectedArt.portraitFullWidth, fullHeight: selectedArt.portraitFullHeight }
      : {};
  // The quote sits in the gap before the second passage; an article with
  // fewer than two headings has no such gap, so it gets no quote.
  const showQuote = Boolean(article.quote) && QUOTED_CATEGORIES.includes(article.category) &&
    article.blocks.filter(block => block.type === 'heading').length >= 2;
  const firstInlinePanel = passages.flatMap(p => p.panels)[0];
  // The quick gallery's set: the portrait, the equipment, then every figure
  // with a picture, in reading order. A figure opens it on its own image URL.
  const artItems: LightboxItem[] = [];
  // A traveler's browsing thumbnail is the square headshot, another cut of the
  // same drawing: in the strip it stood for the portrait, and beside it stood
  // the headshot's own item with the same file, the same picture twice
  // (creator, December 6, 2026). The portrait's thumbnail is the portrait, and
  // the headshot is no picture of the gallery: it stays where it is a face
  // (cards, link previews, picture rows). An old ?art=headshot link opens the
  // portrait (resolveArt). A subject's thumbnail is its own lead, cut small.
  const headshotThumb = ownPortrait && !!selectedArt && 'wide' in selectedArt;
  if (portrait) artItems.push({
    key: 'portrait', image: portrait, thumbnail: headshotThumb ? portrait : artworkFor(artwork.project, article.category, article.id, 'thumbnail') || portrait,
    caption: (customPortrait ? undefined : selectedArt?.portraitCaption) || article.name,
    ...portraitSizes,
  });
  // The turnaround sheet follows the portrait: front, side, three-quarter and back, drawn at one scale for all six.
  if (portrait && ownPortrait && selectedArt && 'turnaround' in selectedArt && selectedArt.turnaround) artItems.push({
    key: 'turnaround', image: selectedArt.turnaround, thumbnail: selectedArt.turnaround, caption: `${article.name}, turnaround`,
    width: selectedArt.turnaroundWidth, height: selectedArt.turnaroundHeight,
    full: selectedArt.turnaroundFull, fullWidth: selectedArt.turnaroundFullWidth, fullHeight: selectedArt.turnaroundFullHeight,
  });
  for (const slot of equipmentSlots(article.route)) {
    if (!slot.image || slot.image === portrait) continue;
    const spread = content.spreads.find(s => s.id === slot.sourceSpread);
    artItems.push({
      key: `equipment:${slot.id}`, image: slot.image, thumbnail: slot.image, caption: slot.subject, width: slot.width, height: slot.height,
      full: slot.full, fullWidth: slot.fullWidth, fullHeight: slot.fullHeight,
      spread: slot.sourceSpread, issue: spread?.issue, pages: spread ? pageRange(spread) : undefined,
    });
  }
  // Keyed by spread, so a shared link survives the set growing; a spread that
  // appears twice on one page takes a count on its second key.
  const keyed = new Map<string, number>();
  [...tablePanels, ...passages.flatMap(p => p.panels), ...gallery].forEach((panel) => {
    const image = panelImage(article, panel, artwork.project);
    if (!image) return;
    const selected = galleryArt(article.category, article.id, panel.id);
    const local = image !== selected?.image;
    const n = (keyed.get(panel.id) ?? 0) + 1;
    keyed.set(panel.id, n);
    artItems.push({
      key: n === 1 ? panel.id : `${panel.id}-${n}`, image, thumbnail: (!local && selected?.thumbnail) || image,
      caption: local ? panel.caption : selected?.caption || panel.caption,
      width: local ? undefined : selected?.width, height: local ? undefined : selected?.height,
      full: local ? undefined : selected?.full, fullWidth: local ? undefined : selected?.fullWidth, fullHeight: local ? undefined : selected?.fullHeight,
      spread: panel.id, pages: panel.cite, issue: content.spreads.find(s => s.id === panel.id)?.issue,
    });
  });
  // A shared link names its picture: ?art=N opens the gallery on arrival, and
  // the open picture is written back so the address bar is always shareable.
  const [lightbox, setLightbox] = useState<number | null>(() => resolveArt(new URLSearchParams(window.location.search).get('art'), artItems.map(item => item.key)));
  useEffect(() => {
    const url = new URL(window.location.href);
    if (lightbox === null) { if (!url.searchParams.has('art')) return; url.searchParams.delete('art'); }
    else url.searchParams.set('art', artItems[lightbox]?.key ?? String(lightbox));
    window.history.replaceState(window.history.state, '', url.toString());
  }, [lightbox]);
  const openArt = useCallback((image: string) => {
    const at = artItems.findIndex(item => item.image === image || sameArt(item.image, image));
    if (at >= 0) setLightbox(at);
  }, [artItems]);
  const references = collectReferences(article, content);
  const citeNumbers = new Map(references.map(r => [r.href, r.n]));
  // An issue guide's call to action opens the reader at that issue's first
  // page, in the reader's own window (creator, September 27, 2026): a real
  // window where the browser allows one, the named tab otherwise, the same
  // window every comic link from an article uses.
  const issueSpreads = article.category === "issues" && article.issue ? content.spreads.filter(s => s.issue === article.issue).sort((a, b) => a.order - b.order) : [];
  const issueOpening = issueSpreads[0];
  const issueClosing = issueSpreads[issueSpreads.length - 1];
  // Since December 6, 2026 a chapter is read on its own, from its cover.
  const issueStart = issueOpening && article.issue ? readerWindowHref(`/read?spread=${chapterCoverId(article.issue)}`) : undefined;
  const issuePages = issueOpening && issueClosing ? `${issueOpening.page}–${issueClosing.page + issueClosing.pages - 1}` : "";
  // Before the reader opens at the issue's first page and overwrites the
  // saved place, that place joins the bookmarks and the reader is left a
  // line to say so. The reader re-checks every id it loads, so the list is
  // read leniently here.
  const keepPlaceForIssue = useCallback(() => {
    if (!issueOpening) return;
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
      const bookmarks = Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string") : [];
      const kept = keepPlace(content.spreads, localStorage.getItem(POSITION_KEY), issueOpening.id, bookmarks);
      if (!kept) return;
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(kept.bookmarks));
      localStorage.setItem(ARRIVAL_NOTICE_KEY, JSON.stringify({ text: kept.notice, at: Date.now() }));
    } catch { /* storage blocked: the reader still opens at the issue */ }
  }, [issueOpening]);
  // Keep the place, then ask for a window; the anchor's target is the fallback tab.
  const openIssue = useCallback((event: React.MouseEvent<HTMLElement>) => {
    keepPlaceForIssue();
    // On a phone the article's own click handler has already opened the reader in this tab.
    if (!issueStart || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const popup = window.open(issueStart, READER_WINDOW, "popup,width=1200,height=850");
    if (popup) {
      event.preventDefault();
      popup.opener = null;
      popup.focus();
    }
  }, [issueStart, keepPlaceForIssue]);
  const sources = collectSources(references, content);
  const external = collectExternalLinks(article);
  const contents: ContentsProps = { headings, gallery: gallery.length > 0, keepReading, apparatus: { notes: article.notes.length > 0, references: references.length > 0, sources: sources.length > 0, external: external.length > 0 } };
  const root = useRef<HTMLDivElement>(null);
  const thumbnailFor = useCallback((a: Article) => artworkFor(artwork.project, a.category, a.id, 'thumbnail'), [artwork.project]);
  // Give every inline citation an anchor the References list can jump back
  // to: cite-N-K, the Nth reference's Kth use, in reading order.
  useEffect(() => {
    const seen = new Map<string, number>();
    root.current?.querySelectorAll<HTMLAnchorElement>('a.spread-cite[data-cite]').forEach(a => {
      const ref = references.find(r => r.href === a.dataset.cite); if (!ref) return;
      const k = (seen.get(ref.href) ?? 0) + 1; seen.set(ref.href, k); a.id = `cite-${ref.n}-${k}`;
    });
    const noted = new Set<string>();
    root.current?.querySelectorAll<HTMLAnchorElement>('sup.note-mark a[data-note]').forEach(a => {
      const id = a.dataset.note!; if (noted.has(id)) return; noted.add(id); a.id = `noteref-${id}`;
    });
  }, [references, article.id]);
  // A comic link opened from the article, whether from a citation, a figure
  // or the hover card. Delegated from the root so the card's link counts too.
  // On a phone the link opens the reader in this tab (see readsInTab); a tap
  // the citation sheet has taken is left to the sheet.
  const navigate = useNavigate();
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onClick = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="/read"][href*="spread="]') : null;
      if (!a) return;
      const spread = new URL(a.getAttribute("href") ?? "", window.location.origin).searchParams.get("spread") ?? "";
      const from = a.closest(".wiki-issue-lead, .wiki-footer-actions") ? "guide" : a.closest(".link-preview") ? "preview" : a.closest("figure") ? "figure" : "citation";
      if (e.defaultPrevented) return;
      trackEvent("wiki_comic_open", { spread, from });
      if (a.target !== READER_WINDOW || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !readsInTab()) return;
      e.preventDefault();
      navigate(a.getAttribute("href")!, { state: FROM_ARTICLE });
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, [navigate]);
  return (
    <Box className="comic-wiki" sx={{ color: tokens.colors.text.primary }} ref={root}>
      <CiteNumbers.Provider value={citeNumbers}>
      <LightboxOpen.Provider value={openArt}>
      <PictureSource.Provider value={pictureSource}>
      <WikiLightbox items={artItems} index={lightbox} onClose={() => setLightbox(null)} onChange={setLightbox} title={article.name} />
      <LinkPreview root={root} thumbnailFor={thumbnailFor} />
      <nav className="wiki-breadcrumb" aria-label="Breadcrumb">
        <Link to="/wiki">Wiki</Link> /{" "}
        <Link to={`/wiki/${browseCategory(article.category)}`}>
          {groups[article.category] || article.category}
        </Link>
      </nav>
      <header className="wiki-heading">
        <Typography variant="h1">
          {listName(article)}
        </Typography>
        {/* No spoiler line under the title (creator, November 16, 2026): it
            repeated on every article. Help's questions answer it once. */}
        {/* An issue guide opens with the issue itself: one button that always
            lands on its first page, and the pages it covers. The place the
            reader was keeping is bookmarked on the way, see keepPlaceForIssue. */}
        {issueStart && (
          <div className="wiki-issue-lead">
            <Button href={issueStart} target={READER_WINDOW} variant="contained" onClick={openIssue}>
              Read this issue
            </Button>
            <p className="wiki-issue-lead__note">Pages {issuePages}. Opens in its own window.</p>
          </div>
        )}
      </header>
      <div className="article-layout">
        <aside>
          <ArticleInfobox article={article} portrait={portrait} portraitWidth={portraitSizes.width} portraitHeight={portraitSizes.height} portraitFull={portraitSizes.full} portraitFullWidth={portraitSizes.fullWidth} caption={customPortrait ? undefined : selectedArt?.portraitCaption} />
          <ArticleContents {...contents} />
          {dockUp && <ArticleDock name={article.name} saved={isSaved} onSave={() => toggleSave(article.route)} />}
          <PhoneContents {...contents} />
        </aside>
        <article>
          {/* A passage names what opens it, so the stylesheet can give each
              gap one owner: 40 above a section, 24 above a subsection, 20 when
              a subheading follows its heading directly, 32 above the quote. */}
          {passages.map((passage, index) => {
            const level = passage.heading && passage.heading.id !== leadId ? passage.heading.level : 0;
            const empty = passage.blocks.length === 0 && passage.panels.length === 0;
            const className = ["article-passage", level ? `article-passage--h${level}` : "article-passage--lead", empty ? "article-passage--empty" : "", index === 1 && showQuote ? "article-passage--quoted" : ""].filter(Boolean).join(" ");
            return <section className={className} key={passage.heading?.id || 'lead'} aria-labelledby={passage.heading?.id === leadId ? undefined : passage.heading?.id}>
            {index === 1 && showQuote && <ArticleQuote article={article} />}
            {passage.heading && passage.heading.id !== leadId && renderBlock(passage.heading, 0)}
            {passage.heading && passage.heading.id !== leadId && <Hatnote routes={passage.heading.main} from={article.route} />}
            {passage.panels.map(panel => <ArticlePanel key={panel.id} article={article} panel={panel} project={artwork.project} inline first={!gallery.length && panel === firstInlinePanel} />)}
            <EquipmentDetails article={article.route} cover={portrait} section={passage.heading?.id} captions={renderBlocks(passage.blocks, passage.heading?.text)} spreads={content.spreads} />
          </section>;
          })}
          {gallery.length > 0 && (
            <section id="comic-gallery">
              <h2>Comic artwork</h2>
              <div className="comic-gallery">
                {gallery.map((panel, i) => <ArticlePanel key={`${panel.id}-${i}`} article={article} panel={panel} project={artwork.project} />)}
              </div>
            </section>
          )}
          <footer className="wiki-article-footer">
            {/* Keep reading. Links that name an article become the same cards
                as the Diepedia index, so the section reads as a shelf rather
                than a list; a link to a browse page stays a plain link. */}
            {(related.length > 0 || notes.length > 0) && <section className="keep-reading" id={keepReading?.id} aria-label={keepReading ? undefined : "Related articles"}>
              {keepReading && <h2>{keepReading.text}</h2>}
              {/* The source's one line on why to go on. It speaks for the whole
                  row, so it sits under the heading, and the article it names
                  leads the cards. */}
              {lede && <p className="keep-reading__lede">{lede}</p>}
              <div className="keep-reading__cards">
                {related.flatMap(link => {
                  const target = content.articles.find(a => a.route === link.href);
                  return target ? [<WikiArticleCard key={link.href} article={target}
                    portrait={artworkFor(artwork.project, target.category, target.id, 'thumbnail')} />] : [];
                })}
              </div>
              {renderBlocks(notes, keepReading?.text)}
              <nav aria-label="Browse" className="wiki-footer-links">
                {related.filter(link => !content.articles.some(a => a.route === link.href)).map(link => <Link key={link.href} to={link.href!}>{link.text}</Link>)}
              </nav>
            </section>}
            <ArticleApparatus notes={article.notes} references={references} sources={sources} external={external} />
            {/* The end of an article is where the comic is most worth
                offering, so reading it is the one action shaped as a primary
                button. Returning to the index sits beside it as the secondary
                choice. The related links above stay plain links: they are
                navigation, not a call to act. */}
            <nav aria-label="More from Diepedia" className="wiki-footer-actions">
              {/* Both take their treatment from the design system now: contained
                  is BONES' white, outlined is its quiet counterpart. They route
                  rather than onClick, so they stay real links - middle-clickable,
                  openable in a new tab, and announced as links. */}
              {article.category === "issues" && issueStart ? (
                <>
                  <Button href={issueStart} target={READER_WINDOW} variant="contained" onClick={openIssue}>
                    Read this issue
                  </Button>
                  <Button component={Link} to="/wiki/issues" variant="outlined">
                    All issues
                  </Button>
                </>
              ) : (
                <>
                  <Button component={Link} to="/read" variant="contained">
                    Read comic
                  </Button>
                  <Button component={Link} to="/wiki" variant="outlined">
                    All articles
                  </Button>
                </>
              )}
              {/* Save, the wiki's bookmark, is the third and quietest action here
                  (creator, November 16, 2026): the floppy disk and one word,
                  filled and `Saved` once it is. The list is the index's Saved tab. */}
              <Button variant="text" startIcon={isSaved ? <SaveIcon /> : <SaveOutlinedIcon />} onClick={() => toggleSave(article.route)}>
                {isSaved ? "Saved" : "Save"}
              </Button>
              {article.updated && (
                <span className="wiki-updated">
                  Last updated <time dateTime={article.updated}>{readableDate(article.updated)}</time>.
                </span>
              )}
            </nav>
          </footer>
        </article>
      </div>
      </PictureSource.Provider>
      </LightboxOpen.Provider>
      </CiteNumbers.Provider>
    </Box>
  );
}
