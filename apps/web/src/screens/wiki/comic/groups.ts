/**
 * The wiki browses in four groups, whatever an article's stable category is:
 * the six characters, the others (the supporting cast), the world (places, organizations,
 * events, concepts and objects together), and the issue guides. Article
 * routes keep their fine category (/wiki/places/...); only browsing folds.
 *
 * Its own module so non-rendering code (the sidebar search index) can read
 * the labels without pulling in the wiki components.
 */

/** Browse group id to display label, in tab order. */
export const browseGroups: Record<string, string> = {
  travelers: "Characters",
  reference: "Others",
  world: "World",
  issues: "Issue guides",
};

/** Browsing groups are broader than stable article identities. */
export function browseCategory(category: string): string {
  switch (category) {
    case "characters":
      return "reference";
    case "places":
    case "organizations":
    case "events":
    case "concepts":
    case "items":
      return "world";
    default:
      return category;
  }
}

/** Category slug (fine or browse) to the label shown for it. */
export const groups: Record<string, string> = Object.fromEntries(
  ["travelers", "characters", "reference", "places", "organizations", "events", "concepts", "items", "world", "issues"].map((c) => [c, browseGroups[browseCategory(c)]])
);

export const categoryOrder = Object.keys(browseGroups);

/**
 * The name for a list. Two articles may share a name (Hell Gate was a place and
 * an event until December 4, 2026); the adapter marks the one that yields with a
 * qualifier, and lists show it so the pair can be told apart. The article's own
 * page keeps the plain name.
 */
export const listName = (a: { name: string; qualifier?: string }) => (a.qualifier ? `${a.name} (${a.qualifier})` : a.name);
