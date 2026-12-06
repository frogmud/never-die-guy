import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const workspaceDirectories = (await Promise.all(['apps', 'packages'].map(async (group) =>
  (await readdir(path.join(root, group), { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(root, group, entry.name))
    // A workspace project is a folder with a manifest, as pnpm reads it: apps/game-computer is plain scripts and
    // apps/game-switch is a Godot project, and neither has one.
    .filter((directory) => existsSync(path.join(directory, 'package.json'))),
))).flat();
const consumers = await Promise.all([
  root,
  ...workspaceDirectories,
].map(async (directory) => ({
  directory,
  manifest: JSON.parse(await readFile(path.join(directory, 'package.json'), 'utf8')),
  require: createRequire(path.join(directory, 'package.json')),
})));

function uses(consumer, dependency) {
  return dependency in (consumer.manifest.dependencies ?? {}) ||
    dependency in (consumer.manifest.devDependencies ?? {});
}

const reactConsumers = consumers.filter((consumer) => uses(consumer, '@vitejs/plugin-react'));
assert.ok(reactConsumers.length, 'Expected an installed React plugin consumer to exercise');

// Code Connect pins its own patched Undici major. Exercise the consumer's own
// resolution without contacting the external service. (The Vercel builder and
// its route compiler left with api/ on 2026-09-19.)
for (const consumer of consumers.filter((candidate) => uses(candidate, '@figma/code-connect'))) {
  const requireFromProvider = createRequire(consumer.require.resolve('@figma/code-connect'));
  test(`${consumer.manifest.name}: @figma/code-connect's HTTP client can read a mocked response`, async () => {
    const { Headers, MockAgent, request } = await import(pathToFileURL(requireFromProvider.resolve('undici')).href);
    const agent = new MockAgent();
    agent.disableNetConnect();
    try {
      agent.get('https://dependency-compat.invalid').intercept({ path: '/health', method: 'GET' })
        .reply(200, 'ready', { headers: { 'content-type': 'text/plain' } });
      const headers = new Headers({ 'x-compatibility-check': 'true' });
      const response = await request('https://dependency-compat.invalid/health', {
        dispatcher: agent,
        headers: Object.fromEntries(headers),
      });
      assert.equal(response.statusCode, 200);
      assert.equal(response.headers['content-type'], 'text/plain');
      assert.equal(await response.body.text(), 'ready');
      agent.assertNoPendingInterceptors();
    } finally {
      await agent.close();
    }
  });
}

for (const consumer of reactConsumers) {
  // The plugin does not export package.json. Its entry is in dist/, and the
  // manifest supplies the ESM entry used by the actual Vite configuration.
  // (From 5.0 the plugin is ESM only, and that export is a plain string.)
  const pluginDirectory = path.dirname(path.dirname(consumer.require.resolve('@vitejs/plugin-react')));
  const pluginManifest = JSON.parse(await readFile(path.join(pluginDirectory, 'package.json'), 'utf8'));
  const pluginExport = pluginManifest.exports['.'];
  const pluginEntry = path.join(pluginDirectory, typeof pluginExport === 'string' ? pluginExport : pluginExport.import);

  for (const jsxRuntime of ['automatic', 'classic']) {
    test(`${consumer.manifest.name}: React ${jsxRuntime} JSX builds with the plugin's requested Babel core`, async () => {
      const { build } = await import(pathToFileURL(consumer.require.resolve('vite')).href);
      const { default: react } = await import(pathToFileURL(pluginEntry).href);
      // Use a normal JSX filename so Vite's JSX transforms process the fixture;
      // the load hook supplies its contents without creating a source file.
      const input = path.join(consumer.directory, '__dependency_compatibility__.jsx');
      const result = await build({
        configFile: false,
        root: consumer.directory,
        logLevel: 'silent',
        plugins: [
          {
            name: 'dependency-compatibility-fixture',
            resolveId(id) { if (id === input) return input; },
            load(id) {
              if (id === input) return `import React from 'react';
                export const proof = BABEL_COMPATIBILITY_SENTINEL;
                export const Widget = () => <button>Ready</button>;`;
            },
          },
          react({
            jsxRuntime,
            babel: {
              plugins: [function compatibilityProbe(api) {
                // Security overrides must satisfy the consumer, not merely
                // select a numerically newer (possibly incompatible) major.
                api.assertVersion(pluginManifest.dependencies['@babel/core']);
                return {
                  visitor: {
                    ReferencedIdentifier(identifier) {
                      if (identifier.node.name === 'BABEL_COMPATIBILITY_SENTINEL') {
                        identifier.replaceWith(api.types.stringLiteral('babel-transform-ran'));
                      }
                    },
                  },
                };
              }],
            },
          }),
        ],
        build: {
          write: false,
          minify: false,
          rollupOptions: {
            input,
            preserveEntrySignatures: 'strict',
            external: ['react', 'react/jsx-runtime'],
            output: { format: 'es' },
          },
        },
      });
      const outputs = (Array.isArray(result) ? result : [result]).flatMap((output) => output.output);
      const code = outputs.filter((output) => output.type === 'chunk').map((output) => output.code).join('\n');
      assert.match(code, /babel-transform-ran/);
      assert.doesNotMatch(code, /BABEL_COMPATIBILITY_SENTINEL|<button>/);
      assert.match(code, jsxRuntime === 'automatic' ? /react\/jsx-runtime/ : /React\.createElement/);
    });
  }
}
