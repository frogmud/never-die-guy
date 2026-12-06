#!/usr/bin/env node
/**
 * The public repository is this one, minus its private parts, as one commit.
 *
 * `git archive` takes tracked files only, so nothing ignored ever travels
 * (.env, logs, dist, node_modules). The manifest beside this file says what
 * else stays home: the planning notes, the local experiments, the artwork
 * ledgers, the private-source pipeline scripts, the chatbase with its
 * absolute paths and the licensed font kit, and which lines of the apps'
 * entry files are rewritten so nothing points at the kit. After the scrub
 * nothing may sit under a forbidden folder, every remaining text file is
 * scanned for the strings that would give a private path away, the workspace is
 * installed with a frozen lockfile, typechecked, built and tested exactly as
 * the public CI will run it, and only then committed.
 *
 *   node scripts/release/export-public.mjs --dry-run       scrub and scan, nothing verified or pushed
 *   node scripts/release/export-public.mjs --verify        plus install, typecheck, build, test
 *   node scripts/release/export-public.mjs --push          verify, then force-push one commit (the launch cut)
 *   node scripts/release/export-public.mjs --push --on-top verify, then commit on top of the public main (a sync)
 *
 * Options: --ref <git ref> (default main), --remote <url>, --out <dir>.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const manifest = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/release/public-manifest.json'), 'utf8'));

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...opts });

/** Every tracked file at a ref, as repo-relative paths. */
export function trackedFiles(ref = 'HEAD') {
  return run('git', ['ls-tree', '-r', '--name-only', ref], { cwd: repo }).split('\n').filter(Boolean);
}

export function isExcluded(file) {
  return manifest.exclude.some((e) => (e.endsWith('/') ? file.startsWith(e) : file === e));
}

export function isAllowed(file) {
  return manifest.allow.includes(file);
}

/** Files that will be exported: tracked, not excluded. */
export function exportedFiles(ref = 'HEAD') {
  return trackedFiles(ref).filter((f) => !isExcluded(f));
}

/** Files under a forbidden folder, wherever it sits in the tree. */
export function forbiddenPaths(files) {
  return files.filter((f) => manifest.forbiddenPaths.some((p) => `/${f}`.includes(`/${p}`)));
}

/**
 * The export's copy of `file`, given its private text: each rewrite's `from`
 * lines are replaced by its `to` lines. A block that no longer matches exactly
 * once throws, so a source edit cannot quietly let the private wiring through.
 */
export function rewrite(file, text) {
  const lines = text.split('\n');
  for (const r of manifest.rewrite.filter((r) => r.file === file)) {
    const at = [];
    for (let i = 0; i + r.from.length <= lines.length; i++) {
      if (r.from.every((l, j) => lines[i + j].trim() === l.trim())) at.push(i);
    }
    if (at.length !== 1) throw new Error(`${file}: the rewrite from "${r.from[0]}" matches ${at.length} times, not once`);
    lines.splice(at[0], r.from.length, ...r.to);
  }
  return lines.join('\n');
}

const isBinary = (buf) => buf.subarray(0, 8000).includes(0);

/** Forbidden strings in the given files (repo-relative under `root`), except allowed files. */
export function scan(root, files) {
  const hits = [];
  for (const file of files) {
    if (isAllowed(file) || file === 'pnpm-lock.yaml') continue;
    const full = path.join(root, file);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) continue;
    const buf = fs.readFileSync(full);
    if (isBinary(buf)) continue;
    const text = buf.toString('utf8');
    for (const needle of manifest.forbidden) if (text.includes(needle)) hits.push(`${file}: ${needle}`);
  }
  return hits;
}

/** Lay down the tracked tree at `ref` under `dest`. */
export function exportTree(dest, ref = 'main') {
  fs.mkdirSync(dest, { recursive: true });
  const archive = path.join(dest, '..', `export-${path.basename(dest)}.tar`);
  run('git', ['archive', '--format=tar', '-o', archive, ref], { cwd: repo });
  run('tar', ['-xf', archive, '-C', dest]);
  fs.rmSync(archive);
}

/** The root scripts without the removed ones, which also leave every `&&` chain that called them. */
export function publicScripts(scripts) {
  const removed = new Set(manifest.removeScripts.map((s) => `pnpm ${s}`));
  return Object.fromEntries(
    Object.entries(scripts)
      .filter(([name]) => !manifest.removeScripts.includes(name))
      .map(([name, cmd]) => [name, cmd.split(' && ').filter((c) => !removed.has(c.trim())).join(' && ')]),
  );
}

/** Remove the excluded paths, rewrite what pointed at them, drop their scripts and their lockfile importers. */
export function scrub(dest) {
  for (const e of manifest.exclude) fs.rmSync(path.join(dest, e), { recursive: true, force: true });

  for (const file of new Set(manifest.rewrite.map((r) => r.file))) {
    const full = path.join(dest, file);
    fs.writeFileSync(full, rewrite(file, fs.readFileSync(full, 'utf8')));
  }

  const pkgPath = path.join(dest, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  pkg.scripts = publicScripts(pkg.scripts);
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

  // A removed workspace must leave the lockfile too, or a frozen install
  // refuses the tree. Importer blocks sit at two-space indent under
  // `importers:`; each runs to the next two-space key.
  const workspaces = manifest.exclude.filter((e) => e.endsWith('/') && fs.existsSync(path.join(repo, e, 'package.json'))).map((e) => e.slice(0, -1));
  const lockPath = path.join(dest, 'pnpm-lock.yaml');
  const lines = fs.readFileSync(lockPath, 'utf8').split('\n');
  const out = [];
  let skipping = false;
  for (const line of lines) {
    const key = /^  ([^\s].*):$/.exec(line)?.[1];
    if (key !== undefined) skipping = workspaces.includes(key);
    else if (/^\S/.test(line)) skipping = false;
    if (!skipping) out.push(line);
  }
  fs.writeFileSync(lockPath, out.join('\n'));
}

/** What the public CI runs, run here first. */
export function verify(dest) {
  const sh = (cmd, args) => run(cmd, args, { cwd: dest, stdio: 'inherit' });
  sh('pnpm', ['install', '--frozen-lockfile']);
  sh('pnpm', ['typecheck']);
  sh('pnpm', ['build']);
  sh('pnpm', ['test']);
}

/** Commit the tree and push it: one squashed commit, or one on top of the public main. */
export function publish(dest, { remote, onTop, message }) {
  const git = (...args) => run('git', args, { cwd: dest });
  if (onTop) {
    const clone = path.join(path.dirname(dest), `${path.basename(dest)}-clone`);
    fs.rmSync(clone, { recursive: true, force: true });
    run('git', ['clone', '--quiet', '--depth', '1', remote, clone]);
    run('rsync', ['-a', '--delete', '--exclude', '.git', '--exclude', 'node_modules', '--exclude', 'dist', '--exclude', '.turbo', `${dest}/`, `${clone}/`]);
    run('git', ['add', '-A'], { cwd: clone });
    run('git', ['commit', '-q', '-m', message], { cwd: clone });
    run('git', ['push', '-q', remote, 'HEAD:main'], { cwd: clone });
    return;
  }
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-q', '-m', message);
  git('push', '-q', '--force', remote, 'HEAD:main');
}

const value = (args, flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};

export function exportPublic(args = process.argv.slice(2)) {
  const ref = value(args, '--ref') ?? 'main';
  const remote = value(args, '--remote') ?? manifest.remote;
  const dest = value(args, '--out') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ndg-public-'));
  const doVerify = args.includes('--verify') || args.includes('--push');
  const doPush = args.includes('--push');
  const onTop = args.includes('--on-top');

  console.log(`export ${ref} -> ${dest}`);
  exportTree(dest, ref);
  scrub(dest);
  const onDisk = fs
    .readdirSync(dest, { recursive: true, withFileTypes: true })
    .filter((d) => !d.isDirectory())
    .map((d) => path.relative(dest, path.join(d.parentPath, d.name)));
  const leaked = forbiddenPaths(onDisk);
  if (leaked.length) {
    console.error(`files under a forbidden folder in the export:\n  ${leaked.join('\n  ')}`);
    process.exit(1);
  }
  const files = exportedFiles(ref).filter((f) => fs.existsSync(path.join(dest, f)));
  const hits = scan(dest, files);
  if (hits.length) {
    console.error(`private strings in the export:\n  ${hits.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`scrubbed: ${files.length} files, nothing forbidden`);
  if (doVerify) verify(dest);
  if (doPush) {
    const sha = run('git', ['rev-parse', '--short', ref], { cwd: repo }).trim();
    publish(dest, { remote, onTop, message: onTop ? `Sync from private main ${sha}` : 'NEVER DIE GUY 1.0' });
    console.log(`pushed ${onTop ? 'on top of' : 'as'} ${remote} main`);
  }
  return dest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) exportPublic();
