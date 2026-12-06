# Illustrated articles

The selected Markdown in `../docs/wiki/` remains the editorial source. The article adapter supports second-, third-, and fourth-level headings. Use topics and meaningful career periods, with abilities explained through demonstrated uses and limits. Keep lookup tables for appearances and genuine comparisons.

## Place a panel in the prose

The existing Selected artwork table accepts two optional columns:

| Source | Caption | Status | Section | Side |
| --- | --- | --- | --- | --- |
| A reference link to the selected spread | What this specific crop shows. | Its actual artwork status. | physical-strength | right |

`Section` is the heading anchor, with or without a leading `#`. A missing or `-` value leaves the image in the end gallery. `Side` accepts `left` or `right`; right is the default. The adapter rejects an unknown section. Status is read by its column name, so placement metadata cannot replace the artwork's review status.

Place a panel once, beside the passage it supports. The image resolver retains the explicit crop assignment and stable reader destination. Inline selections are not repeated in the end gallery. Captions retain both enlargement and reader links; phones stack figures at the associated passage. The right-side contents groups subsections and can collapse each group. On phones the main contents starts closed.

Repeated heading titles receive distinct anchors (`overview`, `overview-2`). Prefer more specific titles when that makes navigation clearer. A fourth level is available for an eventual long arc or ability family; it is not required for short articles.

Known rejected artwork is excluded by `isWikiPanelAllowed` before wiki rendering and artwork fallback. This does not remove the corresponding spread from the comic reader. Review that exclusion when corrected source art is available. Publication selection continues to use the existing explicit release list and snapshot.

## Equipment

The six traveler articles carry an Equipment section on the rule the character wikis use: one paragraph per item, opening with the item's name in bold, then one useful function or distinction, then the page citation. The name links to the item's own article where one exists. The section stays its own second-level heading after Appearance, as the JJK wiki keeps Equipment beside Abilities and Powers, rather than a bullet inside the abilities section.

The app lays the section out one row per item, art beside caption. `content/wiki/equipment.json` holds one slot per paragraph, in reading order, with the subject and the spread the paragraph cites; `content.test.mjs` fails the build when the counts differ. A slot without art shows the shared `ArtworkPlaceholder` from `@neverdieguy/ui`, which names the subject and its page so the hole says what fills it. To fill one, add `image` (a path under `apps/web/public`), `width` and `height` to the slot. The cover portrait is never repeated as a detail.

## Checks

From the repository root, use the installed toolchain:

```sh
node --import tsx --test scripts/wiki/content.test.mjs scripts/wiki/article-structure.test.ts scripts/wiki/assets.test.ts
node node_modules/typescript/bin/tsc --noEmit -p apps/web/tsconfig.json
```

The editorial growth principles are in the parent workspace's `docs/wiki/reconciliation/2026-09-article-depth.md`.
