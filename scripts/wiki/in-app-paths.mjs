import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../../', import.meta.url));

export const defaultArtworkRoot = () => process.env.NDG_IN_APP_ARTWORK_ROOT ||
  path.join(os.homedir(), 'Desktop/september/In-app artwork');

function within(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

// Resolve existing ancestors as well as dangling links before creating files.
function canonicalLocation(filename, links = new Set()) {
  const absolute = path.resolve(filename);
  let stat;
  try { stat = fs.lstatSync(absolute); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return path.join(canonicalLocation(path.dirname(absolute), links), path.basename(absolute));
  }
  if (stat.isSymbolicLink()) {
    if (links.has(absolute)) throw new Error('Artwork storage contains a symlink cycle');
    return canonicalLocation(path.resolve(path.dirname(absolute), fs.readlinkSync(absolute)), new Set([...links, absolute]));
  }
  return fs.realpathSync(absolute);
}

/** Private review metadata lives with the external artwork, never in public Git. */
export function privateArtworkPaths(artworkRoot = defaultArtworkRoot()) {
  const root = path.resolve(artworkRoot);
  const canonicalRoot = canonicalLocation(root);
  const canonicalRepository = fs.realpathSync(repository);
  if (within(repository, root) || within(canonicalRepository, canonicalRoot)) {
    throw new Error('Private artwork storage must be outside the app repository');
  }
  const inventoryPath = path.join(root, 'inventory.json');
  const decisionsPath = path.join(root, 'selection.json');
  for (const filename of [inventoryPath, decisionsPath]) {
    const canonicalFile = canonicalLocation(filename);
    if (!within(canonicalRoot, canonicalFile) || within(canonicalRepository, canonicalFile)) {
      throw new Error('Private artwork metadata must stay inside the external artwork directory');
    }
  }
  return { root, inventoryPath, decisionsPath };
}
