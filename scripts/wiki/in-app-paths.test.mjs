import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { privateArtworkPaths } from './in-app-paths.mjs';

const repository = fileURLToPath(new URL('../../', import.meta.url));

test('private metadata paths stay with external artwork even before installation', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'ndg-private-paths-'));
  try {
    const root = path.join(fixture, 'not-installed-yet');
    assert.deepEqual(privateArtworkPaths(root), {
      root, inventoryPath: path.join(root, 'inventory.json'), decisionsPath: path.join(root, 'selection.json'),
    });
    assert.equal(fs.existsSync(root), false, 'path lookup does not create files');
    assert.throws(() => privateArtworkPaths(path.join(repository, 'content', 'private-art')), /outside the app repository/);
  } finally { fs.rmSync(fixture, { recursive: true, force: true }); }
});

test('private storage rejects symlink routes back into public Git', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'ndg-private-links-'));
  try {
    fs.symlinkSync(repository, path.join(fixture, 'repo-link'));
    assert.throws(() => privateArtworkPaths(path.join(fixture, 'repo-link', 'private-art')), /outside the app repository/);
    const root = path.join(fixture, 'artwork');
    fs.mkdirSync(root);
    fs.symlinkSync(path.join(repository, 'content', 'not-a-real-private-selection.json'), path.join(root, 'selection.json'));
    assert.throws(() => privateArtworkPaths(root), /inside the external artwork directory/);
  } finally { fs.rmSync(fixture, { recursive: true, force: true }); }
});
