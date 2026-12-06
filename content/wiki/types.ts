export interface Inline {
  text: string;
  href?: string;
  style?: "strong" | "em" | "code";
  /** A footnote mark: `text` is its letter, `note` the id of the note it opens. */
  note?: string;
}
export type Block =
  | {
      type: "heading"; level: number; id: string; text: string;
      /**
       * The hatnote: routes of the articles this section summarises, from a
       * `Main article: [Name](link)` line directly under the heading in the
       * source. The page prints "Main article: Name" under the heading.
       */
      main?: string[];
    }
  | { type: "paragraph" | "list-item"; content: Inline[] }
  | { type: "table"; rows: Inline[][][] };
export interface Article {
  id: string;
  category: string;
  name: string;
  /**
   * Set only when another article shares the name, and only on the article
   * that yields: "Event" on the Hell Gate affair, while the doorway keeps the
   * plain name. Lists and the page title show name and qualifier.
   */
  qualifier?: string;
  route: string;
  spoilerScope: string;
  issue?: number;
  volume?: number;
  /** Other names the article is known by, from frontmatter. */
  aliases: string[];
  /** Organizations the subject belongs to, from frontmatter `affiliations:` slugs. */
  affiliations: { name: string; route: string }[];
  /** The people the subject works alongside, from frontmatter `worksWith:` slugs. */
  worksWith: { name: string; route: string }[];
  /** ISO date the source Markdown was last edited. */
  updated?: string;
  /**
   * A line the subject says, from frontmatter `quote:` / `quoteSource:` /
   * `quoteIssue:`. Shown between the opening section and the one after it, so a
   * character article leads with their own voice before the biography. `issue`
   * is resolved from the slug at compile time, so it always points at an issue
   * article that exists in this build.
   */
  quote?: {
    text: string;
    source?: string;
    issue?: { name: string; number?: number; volume?: number; route: string };
  };
  /**
   * Where the subject stands at the end of the article's spoiler scope, from
   * frontmatter `status:`. Rendered behind a show/hide link in the infobox
   * because the value itself is the spoiler.
   */
  status?: { value: string };
  /**
   * The earliest issue the article cites, derived at compile time from its
   * spread citations and issue-guide links (frontmatter `firstAppearance:`
   * names an issue slug to override). Issue guides are their own. Absent only
   * on world-background articles that cite nothing.
   */
  firstAppearance?: { number: number; name: string; route: string };
  /**
   * Works the article draws on beyond the comic, from `content/wiki/sources.json`:
   * the company's public site as the in-world record, and anything external.
   * Rendered in the Sources section at the foot of the article.
   */
  sources?: { kind: "hero-corp" | "external"; title: string; url: string; site: string }[];
  review: boolean;
  /** Explanatory footnotes, from `[^id]: text` lines, in order of first use. */
  notes: { id: string; content: Inline[] }[];
  blocks: Block[];
  gallery: {
    id: string;
    caption: string;
    /** The page numbers this spread prints as, "79–80"; the figure's citation mark. */
    cite?: string;
    status: string;
    /** Heading anchor beside which this panel belongs; omitted for end galleries. */
    section?: string;
    side?: "left" | "right";
  }[];
}
export interface Spread {
  id: string;
  order: number;
  issue: number;
  width: number;
  height: number;
  /** First page number in the digital edition; the wiki cites pages, not spreads. */
  page: number;
  /** 2 for a landscape spread (two facing pages), 1 for a portrait page. */
  pages: 1 | 2;
}
export interface WikiContent {
  review: boolean;
  articles: Article[];
  spreads: Spread[];
}
/** An issue guide as the shelf and the reader show it: its name and lead line, no body. */
export interface ReaderIssue {
  id: string;
  name: string;
  route: string;
  issue?: number;
  /** The guide's first paragraph as plain text, the shelf's blurb. */
  lead: string;
}
/** The reader's slice of the wiki (`virtual:ndg-reader`): the spreads, and the issue guides in issue order. */
export interface ReaderContent {
  review: boolean;
  spreads: Spread[];
  issues: ReaderIssue[];
}
