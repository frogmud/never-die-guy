#!/usr/bin/env node
/**
 * The launch button, in two stages.
 *
 * `ds` is the design system: the public repository and the two packages on
 * npm. neverdie.design and the BONES file on Figma Community went out ahead of
 * it on December 5, 2026. `site` is neverdieguy.com: the comic, the wiki, the
 * game and the download, the tag and the release.
 *
 *   node scripts/release/launch.mjs --check ds|site      read-only preflight; every line must pass
 *   node scripts/release/launch.mjs --rehearse ds|site   everything that can be undone. ds: export to the
 *                                                        still-private public repo and a dry-run npm publish.
 *                                                        site: the export verified and not pushed, and a preview
 *                                                        build of the open site
 *   node scripts/release/launch.mjs --go ds|site         the real thing, in order; stops at the first failure
 *   node scripts/release/launch.mjs --lock [both]        rollback: close neverdieguy.com again, or both sites
 *
 * The wiki promotion is a PR merged beforehand, not a step here; --check site
 * verifies it. The trademark screenshots are manual and printed at the end.
 * See docs/release/launch.md.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { exportPublic, exportedFiles, manifest, repo, scan } from './export-public.mjs';
import { LOCK_KEY, PROJECTS, deploy, envDelete, envFind, envUpsert, team, waitReady } from './vercel.mjs';

const VERSION = '1.0.1';
const TAG = `v${VERSION}`;
const PACKAGES = ['packages/tokens', 'packages/ui'];

const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', cwd: repo, stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();
const shLoud = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: repo, stdio: 'inherit', ...opts });
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(repo, p), 'utf8'));

/** The names the two packages publish under, read from their own files. */
const NAMES = PACKAGES.map((p) => readJson(`${p}/package.json`).name);

/** A package's version on npm, or undefined when it was never published. */
function onNpm(name) {
  try {
    return sh('npm', ['view', name, 'version']);
  } catch (e) {
    if (/E404/.test(String(e.stderr ?? e.message))) return undefined;
    throw e;
  }
}

// ---------------------------------------------------------------- checks

const STAGES = ['ds', 'site'];

/** A check with no `stages` belongs to both. */
const checks = [
  {
    name: 'clean tree on main at origin/main',
    run() {
      sh('git', ['fetch', '-q', 'origin']);
      const branch = sh('git', ['branch', '--show-current']);
      const dirty = sh('git', ['status', '--porcelain']);
      const local = sh('git', ['rev-parse', 'HEAD']);
      const remote = sh('git', ['rev-parse', 'origin/main']);
      if (branch !== 'main') throw new Error(`on ${branch}`);
      if (dirty) throw new Error('uncommitted changes');
      if (local !== remote) throw new Error('HEAD is not origin/main');
    },
  },
  {
    // CI runs on a pull request and not again on the merge, so main's HEAD has a run only when one is asked for.
    name: 'CI green for HEAD (gh workflow run ci.yml --ref main)',
    run() {
      const head = sh('git', ['rev-parse', 'HEAD']);
      const runs = JSON.parse(sh('gh', ['run', 'list', '--workflow', 'ci.yml', '--commit', head, '--limit', '10', '--json', 'headSha,conclusion,status']));
      if (!runs.length) throw new Error('no CI run for HEAD');
      if (!runs.some((r) => r.conclusion === 'success')) throw new Error(`CI ${runs[0].status} ${runs[0].conclusion ?? ''}`);
    },
  },
  { name: 'pnpm test', run: () => sh('pnpm', ['test']) },
  { name: 'pnpm test:wiki:sources', stages: ['site'], run: () => sh('pnpm', ['test:wiki:sources']) },
  { name: 'pnpm typecheck', run: () => sh('pnpm', ['typecheck']) },
  {
    name: 'wiki promoted: release allowlist equals staging, snapshot fresh, every article published',
    stages: ['site'],
    async run() {
      const release = readJson('content/wiki/release.json');
      const staging = readJson('content/wiki/staging/release.json');
      if (JSON.stringify(release.articles) !== JSON.stringify(staging.articles)) throw new Error('release.json differs from the staging allowlist');
      if (release.articles.length === 0) throw new Error('release allowlist is empty');
      const { compileContent } = await import('../wiki/content.mjs');
      const hosted = compileContent();
      if (hosted.articles.length !== release.articles.length) throw new Error(`snapshot has ${hosted.articles.length} of ${release.articles.length}`);
      compileContent({ fromSources: true });
    },
  },
  {
    name: 'hosted art covers every spread of the book; none awaits its artwork',
    stages: ['site'],
    async run() {
      const { awaitingArt } = await import('../wiki/content.mjs');
      if (awaitingArt.length) throw new Error(`${awaitingArt.length} spreads await artwork: ${awaitingArt.join(', ')}`);
      const slots = readJson('content/wiki/hosted-art.json').slots;
      const missing = readJson('content/wiki/spreads.json').filter(s => !slots[`reader:${s.id}`]).map(s => s.id);
      if (missing.length) throw new Error(`no hosted page for ${missing.join(', ')}`);
    },
  },
  {
    name: 'public export scrub passes on the tracked tree',
    run() {
      const hits = scan(repo, exportedFiles('HEAD'));
      if (hits.length) throw new Error(hits.slice(0, 5).join('; '));
    },
  },
  {
    name: `packages at ${VERSION} with the public repository url`,
    run() {
      for (const p of PACKAGES) {
        const pkg = readJson(`${p}/package.json`);
        if (pkg.version !== VERSION) throw new Error(`${pkg.name} is ${pkg.version}`);
        if (!pkg.repository?.url?.includes(manifest.repo)) throw new Error(`${pkg.name} repository.url is ${pkg.repository?.url}`);
        if (pkg.publishConfig?.dependencies) throw new Error(`${pkg.name} still pins publishConfig.dependencies`);
      }
    },
  },
  {
    // The tag, the footer and the download name one version. The packages reached it first, on npm's trusted publishing.
    name: `the site and its download at ${VERSION}`,
    stages: ['site'],
    run() {
      const { version } = readJson('apps/web/package.json');
      if (version !== VERSION) throw new Error(`apps/web is ${version}: set it to ${VERSION} and cut the download again`);
      const cut = readJson('apps/web/src/data/releases.json').some((r) => r.version === VERSION);
      if (!cut) throw new Error(`releases.json has no ${VERSION}: cut the download again`);
    },
  },
  {
    name: 'npm pack lists LICENSE, README and dist for both packages',
    run() {
      for (const p of PACKAGES) {
        const out = sh('npm', ['pack', '--dry-run', '--json'], { cwd: path.join(repo, p) });
        const files = JSON.parse(out)[0].files.map((f) => f.path);
        for (const need of ['LICENSE', 'README.md', 'dist/index.js']) if (!files.includes(need)) throw new Error(`${p} pack lacks ${need}`);
      }
    },
  },
  {
    // neverdie.design is open since December 5, 2026; the game's site stays closed until `--go site`.
    name: `${LOCK_KEY} set on ${PROJECTS.game.name}`,
    async run() {
      if (!(await envFind(PROJECTS.game.id, LOCK_KEY))) throw new Error(`${PROJECTS.game.name} is not locked`);
    },
  },
  {
    name: `${manifest.repo} exists and is still private`,
    stages: ['ds'],
    run() {
      const { visibility } = JSON.parse(sh('gh', ['repo', 'view', manifest.repo, '--json', 'visibility']));
      if (visibility !== 'PRIVATE') throw new Error(`the repository is ${visibility.toLowerCase()} already`);
    },
  },
  {
    name: `neither package at ${VERSION} on npm yet`,
    stages: ['ds'],
    run() {
      for (const name of NAMES) if (onNpm(name) === VERSION) throw new Error(`${name} is already published`);
    },
  },
  {
    name: `${manifest.repo} is public and both packages are at ${VERSION} on npm`,
    stages: ['site'],
    run() {
      const { visibility } = JSON.parse(sh('gh', ['repo', 'view', manifest.repo, '--json', 'visibility']));
      if (visibility !== 'PUBLIC') throw new Error(`the repository is ${visibility.toLowerCase()}: run --go ds first`);
      for (const name of NAMES) if (onNpm(name) !== VERSION) throw new Error(`${name} is not at ${VERSION} on npm: run --go ds first`);
    },
  },
  {
    name: `no ${TAG} tag yet, here or there`,
    stages: ['site'],
    run() {
      if (sh('git', ['ls-remote', '--tags', 'origin', TAG])) throw new Error(`${TAG} is on origin`);
      if (sh('git', ['ls-remote', '--tags', manifest.remote, TAG])) throw new Error(`${TAG} is on ${manifest.repo}`);
    },
  },
  {
    name: 'Vercel team on the pro plan',
    async run() {
      const t = await team();
      if (t.billing?.plan !== 'pro') throw new Error(`plan ${t.billing?.plan}`);
    },
  },
];

async function check(stage) {
  let failed = 0;
  for (const c of checks.filter((c) => !c.stages || c.stages.includes(stage))) {
    try {
      await c.run();
      console.log(`  ok   ${c.name}`);
    } catch (e) {
      failed++;
      console.log(`  FAIL ${c.name}: ${String(e.message ?? e).split('\n')[0]}`);
    }
  }
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks pass');
  return failed === 0;
}

// ---------------------------------------------------------------- pieces

/** A page or a file of a deployment: through `vercel curl` for one behind deployment protection. */
async function fetchText(u, via) {
  if (via) return sh('vercel', ['curl', u, '--scope', 'kevin-grzejkas-projects'], { maxBuffer: 1 << 28 });
  const res = await fetch(u);
  if (res.status !== 200) throw new Error(`${u} answered ${res.status}`);
  return res.text();
}

const WIKI_ROUTE = '/wiki/travelers/never-die-guy';

/**
 * Whether the build carries the wiki. Its articles are not in the first download: they ride in a
 * file the entry names and asks for later, so each of those is read until one holds an article's route.
 */
async function carriesWiki(url, entry, { via } = {}) {
  if (entry.includes(WIKI_ROUTE)) return true;
  for (const chunk of new Set(entry.match(/assets\/[\w.-]+\.js/g) ?? [])) {
    if ((await fetchText(new URL(`/${chunk}`, url).href, via)).includes(WIKI_ROUTE)) return true;
  }
  return false;
}

async function siteIsOpen(url, { via } = {}) {
  const html = await fetchText(url, via);
  if (html.includes('content="noindex"')) throw new Error(`${url} still carries noindex`);
  const bundle = /\/assets\/index-[^"]+\.js/.exec(html)?.[0];
  if (!bundle) throw new Error(`${url}: no bundle in the HTML`);
  const js = await fetchText(new URL(bundle, url).href, via);
  if (js.includes('Out for art')) throw new Error(`${url} still serves the closed build`);
  return js;
}

/** Opens neverdieguy.com. neverdie.design is open already and is only read. */
async function lift() {
  const p = PROJECTS.game;
  const env = await envFind(p.id, LOCK_KEY);
  if (env) await envDelete(p.id, env.id);
  console.log(`  ${p.name}: ${LOCK_KEY} removed`);
  const d = await deploy(p, { production: true });
  await waitReady(d.id);
  console.log(`  ${p.name}: production ready`);
  const game = await siteIsOpen(p.domain);
  if (!(await carriesWiki(p.domain, game))) throw new Error('the game bundle carries no wiki routes');
  await siteIsOpen(PROJECTS.bones.domain);
  console.log('  both domains open, noindex gone, wiki routes present');
}

/** Closes neverdieguy.com again, or with `both` the design system's site as well. */
async function lock(which) {
  if (which !== undefined && which !== 'both') throw new Error('usage: launch.mjs --lock [both]');
  const projects = which === 'both' ? Object.values(PROJECTS) : [PROJECTS.game];
  for (const p of projects) {
    await envUpsert(p.id, LOCK_KEY, '1');
    console.log(`  ${p.name}: ${LOCK_KEY}=1`);
  }
  const deployments = await Promise.all(projects.map((p) => deploy(p, { production: true })));
  for (const d of deployments) await waitReady(d.id);
  console.log(`  closed: ${projects.map((p) => p.name).join(', ')}`);
}

/** Waits for both packages to show the version on npm, and fails if either does not. */
function waitForNpm() {
  for (let i = 0; i < 24 && NAMES.some((name) => onNpm(name) !== VERSION); i++) execFileSync('sleep', ['5']);
  for (const name of NAMES) {
    const found = onNpm(name);
    if (found !== VERSION) throw new Error(`${name} is ${found ?? 'not'} on npm`);
    console.log(`  ${name} ${found}`);
  }
}

function publishWorkflow({ dryRun }) {
  // A workflow that has just been pushed takes a moment to be known: asked for too soon, it is "not found on the default branch".
  for (let i = 0; ; i++) {
    try {
      sh('gh', ['workflow', 'view', 'publish.yml', '--repo', manifest.repo]);
      break;
    } catch (e) {
      if (i === 11) throw e;
      execFileSync('sleep', ['5']);
    }
  }
  shLoud('gh', ['workflow', 'run', 'publish.yml', '--repo', manifest.repo, '--ref', 'main', '-f', `dry_run=${dryRun}`]);
  // The run takes a moment to appear.
  let id;
  for (let i = 0; i < 12 && !id; i++) {
    execFileSync('sleep', ['5']);
    const runs = JSON.parse(sh('gh', ['run', 'list', '--repo', manifest.repo, '--workflow', 'publish.yml', '--limit', '1', '--json', 'databaseId,status']));
    if (runs[0] && runs[0].status !== 'completed') id = runs[0].databaseId;
  }
  if (!id) throw new Error('publish run did not start');
  shLoud('gh', ['run', 'watch', String(id), '--repo', manifest.repo, '--exit-status']);
}

const MANUAL = {
  ds: `
Left for hands:
  1. neverdie.design: follow its two npm links, its Source link and its install line.
  2. In a fresh folder: npm install ${NAMES.join(' ')}
  3. Posts, if the design system gets its own.
`,
  site: `
Left for hands:
  1. The deployed-build checklist in docs/release/2026-10-17-release-handoff.md, the download most of all:
     /download lists each zip, and each downloaded file's SHA-256 is the one the page shows.
  2. Trademark evidence, the same day: node scripts/release/evidence.mjs into the uspto/evidence folder of the planning workspace.
     Keep the deployment date and the first-use date as two fields.
  3. Posts.
  4. Vercel: the game project's Analytics > Events panel should show the first match_start within the hour.
`,
};

// ---------------------------------------------------------------- modes

async function rehearse(stage) {
  if (stage === 'ds') {
    console.log('1. export to the public repo while it is still private');
    exportPublic(['--push']);
    console.log('2. dry-run publish from it');
    publishWorkflow({ dryRun: true });
  } else {
    console.log('1. the export, verified and not pushed');
    exportPublic(['--verify']);
    console.log('2. a preview build of main (open, behind deployment protection)');
    const d = await deploy(PROJECTS.game);
    const ready = await waitReady(d.id);
    const js = await siteIsOpen(`https://${ready.url}`, { via: 'vercel' });
    if (!(await carriesWiki(`https://${ready.url}`, js, { via: 'vercel' }))) throw new Error('the preview bundle carries no wiki routes');
    console.log(`  ${PROJECTS.game.name}: preview open at https://${ready.url}`);
  }
  console.log('\nrehearsal complete; nothing public changed');
}

/** The design system: the public repository, then the two packages. No tag: that is the site's. */
async function goDs() {
  console.log('\n1. export and open the public repo');
  exportPublic(['--push']);
  shLoud('gh', ['repo', 'edit', manifest.repo, '--visibility', 'public', '--accept-visibility-change-consequences']);
  console.log('\n2. publish the packages');
  publishWorkflow({ dryRun: false });
  waitForNpm();
  console.log('\n3. the design system\'s site');
  await siteIsOpen(PROJECTS.bones.domain);
  console.log(`  ${PROJECTS.bones.domain} is open`);
}

/** neverdieguy.com: the public repository brought up to main, the tag and the releases, then the lock. */
async function goSite() {
  console.log('\n1. bring the public repo up to main');
  exportPublic(['--push', '--on-top']);
  console.log(`\n2. tag ${TAG} and release, private and public`);
  sh('git', ['tag', '-a', TAG, '-m', `NEVER DIE GUY ${VERSION}`]);
  sh('git', ['push', '-q', 'origin', TAG]);
  const notes = path.join(repo, 'docs/release', `notes-${VERSION}.md`);
  shLoud('gh', ['release', 'create', TAG, '--title', `NEVER DIE GUY ${VERSION}`, '--notes-file', notes]);
  // The public release fires publish.yml, which finds both packages on npm already and publishes nothing.
  shLoud('gh', ['release', 'create', TAG, '--repo', manifest.repo, '--target', 'main', '--title', `NEVER DIE GUY ${VERSION}`, '--notes-file', notes]);
  console.log('\n3. open the site');
  await lift();
}

async function go(stage) {
  if (!(await check(stage))) process.exit(1);
  await (stage === 'ds' ? goDs() : goSite());
  console.log(MANUAL[stage]);
}

const [mode, arg] = process.argv.slice(2);
const staged = { '--check': check, '--rehearse': rehearse, '--go': go };
const usage = 'usage: launch.mjs --check ds|site | --rehearse ds|site | --go ds|site | --lock [both]';
if (!(mode === '--lock' || (staged[mode] && STAGES.includes(arg)))) {
  console.error(usage);
  process.exit(2);
}
const started = mode === '--lock' ? lock(arg) : staged[mode](arg);
started.then((ok) => process.exit(ok === false ? 1 : 0), (e) => { console.error(e.message ?? e); process.exit(1); });
