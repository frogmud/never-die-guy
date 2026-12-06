# HERO CORP

The company's public website. A separate app from `apps/web` on purpose.

HERO CORP is inside the fiction and never acknowledges the comic, the reader,
the issue guides, the creator, or the print shop. Running it as its own app on
its own hostname makes that structural instead of a rule someone has to
remember: there is no shared shell and no shared navigation, so a cross-link
cannot appear by accident.

The reverse direction is fine and intended. The game advertises HERO CORP on
every room clear (`apps/web/src/data/hero-corp-ads.ts`). The company does not
advertise the game's real-world existence back.

## Run it

```bash
pnpm --filter @ndg/hero-corp dev       # http://localhost:5176
pnpm --filter @ndg/hero-corp build
pnpm --filter @ndg/hero-corp preview
```

## Layout

| Path | What it is |
| --- | --- |
| `src/App.tsx` | Routes. Home at `/`, every other page through `HeroCorpPage`. |
| `src/site/siteMap.ts` | The whole site as data: 7 sections, 26 pages. Add pages here. |
| `src/site/content.ts` | Company copy, plus `HERO_CORP_BASE` and `HERO_CORP_HOME`. |
| `src/site/HeroCorpShell.tsx` | Header, footer, navigation, light/dark state. |
| `src/site/palette.ts` | Black and white in both modes. Not a BONES palette. |
| `src/site/ImageSlot.tsx` | Selected photographs, with labelled placeholders for unfilled positions. |

Typography and components come from `@neverdieguy/tokens` and
`@neverdieguy/ui` as workspace dependencies, so BONES stays the single source
and cannot drift. The pixel font is deliberately absent: it is the game's
chrome, not the company's.

`HERO_CORP_BASE` is `''` because the site is at a domain root. It exists so the
site can be mounted under a path again without touching the screens.

## Tests

```bash
pnpm --filter @ndg/hero-corp test
```

Six content guards, not rendering tests. They assert the editorial boundaries that are easy to
break by accident once there are two dozen thin pages: no visible copy mentioning the comic, an
issue, the creator, a print shop, or a wiki; nothing that transacts or collects visitor details;
no invented figures; no em dashes; unique well-formed page paths reachable from the site map; and
unique image slot ids that all declare a ratio.

Run them after editing `content.ts` or `siteMap.ts`. They are the reason a stray "read the comic"
cannot reach this surface quietly.

## Artwork

Every intended image position is an `ImageSlot` with a stable id, a label, and
an aspect ratio. The brand is headed for black and white photography. Slots are
preview scaffolding and are meant to disappear as real images are chosen.

## Deploying

Deployed as the Vercel project `herocorpusa` (second project on this same
repository, set up 2026-09-14) at `herocorpusa.com`. Every push to `main`
deploys the site. The settings that make it work:

- **Root Directory** is `apps/hero-corp`. This is the important setting; it
  makes Vercel read `apps/hero-corp/vercel.json` rather than the repo-root one
  that builds the game. Build settings come from that file, which installs
  from the workspace root so the `@neverdieguy/*` workspace dependencies
  resolve.
- `herocorpusa.com` is registered through Vercel and was already on Vercel
  nameservers, so attaching it to the project needed no DNS record work.
  `www.herocorpusa.com` redirects to the apex.
- `VITE_VACATION` is deliberately not set on this project. That variable
  closes the game's site while artwork is finished; the company site has
  nothing to wait for. Keep it that way.

The repo-root `vercel.json` is untouched and still builds `apps/web` for
neverdieguy.com. The two projects share a repository and nothing else.

The code is decoupled enough to move to its own repository later if the
corporate site should live alone. That would need `@neverdieguy/tokens` and
`@neverdieguy/ui` published to npm first, since both are 404 there today.

## Headquarters page (2026-09-20)

`/company/headquarters` describes the building floor by floor (reception and screening, secure receiving, the recovery lab, the skyway, the restricted level, the office of the General) with a photographic tour of the tower, entrance, receiving room, recovery lab, skyway, boardroom, and penthouse. It exists so the wiki's building pages have a real external link; it names nothing the wiki does not.

## Place photography (November 18, 2026)

`public/photography/places/` contains twelve versioned WebP photographs generated
from the creator’s current place drawings. The tower is HERO CORP in Jersey City,
NJ, with the penthouse in its upper floors. Its sign uses the supplied official
logo. The entrance, skyway, and recovery-lab images retain the accepted first set.

The homepage and existing company, headquarters, leadership, field-assignment,
recovery, entertainment, careers, and community pages use the collection.
Hell Gate is included as `hell-gate-v001.webp` for later use; no page references
it because the corporate site remains before the Point Pleasant Disaster.
Original photographs stay available at their existing paths.

The homepage hero centers both lines of the supplied outlined tagline and the
introductory copy. Its silent twelve-second skyway loop has a play/pause control;
reduced-motion preference or a video error leaves the still photograph visible.
The compact loop lives at `public/video/hero-corp-skyway-loop-v001.mp4`.
