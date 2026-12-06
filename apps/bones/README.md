# BONES

The design system's own site, for `neverdie.design`. A separate app from
`apps/web` on purpose: the main app carries a footer link and nothing else, so
the gallery's DOM never rides along with the game.

Code-split pages in a design system's shape, mirroring the index page of the
BONES Figma file: Home (what BONES is and where it runs), Using the packages,
four Foundations pages (Color, Type, Space, Motion, read straight from
`@neverdieguy/tokens`), Components in the file's five groups, and Raw assets
(Icons, Logo). A component of `@neverdieguy/ui` has a page with a playground,
variants, a props table, usage and accessibility. A piece that is drawn in
the app and has no export has a page with its Figma pictures, its rules and
where its code is. Dark only. NDG Sans and NDG Mono, the company's own faces
(`public/fonts/ndg/`, declared in `src/styles/ndg-faces.css`, both written by
`scripts/fonts/ndg-suite/app.py`); the pixel face only where a component uses it.

## Run it

```bash
pnpm --filter @ndg/bones dev       # http://localhost:5177
pnpm --filter @ndg/bones build
pnpm --filter @ndg/bones preview
```

## Deploy

Deployed as the Vercel project `neverdie-design` (third project on this
repository, created 2026-09-21 through the Vercel API, not the dashboard) at
`neverdie.design`. Every push to `main` deploys the site. The settings that
make it work:

- **Root Directory** is `apps/bones`, so Vercel reads `apps/bones/vercel.json`
  (the build command runs turbo for `@ndg/bones` from the repo root) rather
  than the repo-root file that builds the game.
- `neverdie.design` is registered at DreamHost and stays on DreamHost
  nameservers. Vercel reaches it through one A record at DreamHost,
  `neverdie.design -> 76.76.21.21`. The Vercel project redirects
  `www.neverdie.design` to the apex (308), but DreamHost carries no `www`
  record (checked November 19, 2026), so `www` does not resolve. It starts
  working when a `www` CNAME to `cname.vercel-dns.com` is added at DreamHost.
  The domain carried no other records when it moved, no mail included.
- Deployment protection is Vercel's default for the team, all deployments
  except custom domains, so the `vercel.app` URLs ask for a login and the
  real domain does not. `vercel curl <url>` reads a protected URL from the CLI.

## Closing the site

Set `VITE_VACATION=1` on the `neverdie-design` Vercel project (production
target) and redeploy: every path then answers with the closed card in
`src/site/Closed.tsx` and the HTML carries `<meta name="robots"
content="noindex">`, injected at build time by the plugin in `vite.config.ts`.
Removing the variable and redeploying opens the site; the launch script does
both projects at once. Unset locally, so `pnpm dev` is never closed.

## Layout

| Path | What it is |
| --- | --- |
| `src/App.tsx` | Theme, routes, lazy pages. |
| `src/site/Shell.tsx` | Header, nav, footer. |
| `src/site/content.ts` | The words and the links, as data. |
| `src/site/theme.ts` | The MUI theme built from the tokens. |
| `src/site/nav.ts` | The registry, in the Figma index's groups and order, and the sidebar. |
| `src/site/figma-index.json` | A snapshot of the Figma file: its index, set names, variables and icon names. |
| `src/site/patterns.ts` | The pieces drawn in the app: pictures, rules, code. |
| `src/site/art.ts`, `logos.ts` | The drawings and logos shown, each a copy of a file the apps ship. |
| `src/site/registry.test.ts` | `pnpm test:bones`: the site against the package, the apps and the snapshot. |
| `public/figma/`, `public/art/`, `public/logos/` | Exports of Figma component sets; copies made by `scripts/bones/art.mjs` and `logos.mjs`. |
| `src/site/pages/` | Home, Use, `foundations/`, and `components/` (`docs.ts` maps a registry entry to its page, `previews.tsx` renders the overview, one `*Doc.tsx` per component). |

The Figma file (BONES v2) is the structure's source; the packages are the
values' source. When a component is exported, add its registry entry to
`src/site/nav.ts`, its preview to `previews.tsx`, and its page to `docs.ts`.

## Keeping it the same as Figma

`figma-index.json` is read from the file through the Figma MCP server, not in
CI. After the index, a variable, a set's name or the icon set changes in
Figma, read it again, update the snapshot, and run:

```bash
node scripts/bones/icons.mjs    # the Icons page's imports, from the snapshot
node scripts/bones/logos.mjs    # the logo files, from the apps' own
node scripts/bones/art.mjs      # the drawings, copied from the wiki's
pnpm test:bones
```

The test names what no longer agrees: a row of the index with no page, an
entry whose set was renamed, a variable that left its token, a picture or a
code path that is gone. A row that should have no page goes in `FIGMA_ONLY`
in `nav.ts`, with the reason, and the Components page lists it.
