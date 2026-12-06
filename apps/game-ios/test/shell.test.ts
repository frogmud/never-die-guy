/**
 * The iPhone app's shell, read as files: what must hold before a macOS
 * runner is asked to build it (.github/workflows/ios.yml).
 *
 * The app ships its own pages and never loads one from a server; it is
 * upright only on a phone; its identity is typed once; its icon is the
 * skull, opaque, at the one size Xcode asks for; and the taps the web source
 * sends are ones the installed Haptics plugin answers, since that source
 * calls the bridge by name rather than through the plugin's own JavaScript
 * (apps/web/src/utils/haptics.ts).
 *
 * NEVER DIE GUY
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { HAPTIC_CALLS } from '../../web/src/utils/haptics.ts';

const shell = join(__dirname, '..');
const repo = join(shell, '../..');
const read = (file: string) => readFileSync(join(shell, file), 'utf8');
const fromShell = createRequire(join(shell, 'package.json'));

const config = read('capacitor.config.ts');
const identity = read('Identity.xcconfig');
const project = read('ios/App/App.xcodeproj/project.pbxproj');
const plist = read('ios/App/App/Info.plist');

/** The strings under a key of the property list whose value is an array. */
function plistArray(key: string): string[] {
  const block = new RegExp(`<key>${key}</key>\\s*<array>([\\s\\S]*?)</array>`).exec(plist);
  assert.ok(block, `Info.plist has no ${key}`);
  return [...block[1].matchAll(/<string>([^<]+)<\/string>/g)].map((m) => m[1]);
}

/** A PNG's width, height and colour type, from its header. */
function png(file: string) {
  const bytes = readFileSync(join(shell, file));
  assert.equal(bytes.subarray(1, 4).toString('latin1'), 'PNG', `${file} is not a PNG`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), colourType: bytes[25] };
}

test('the app carries its own pages: no server address, and the web build\'s ios target as its folder', () => {
  assert.doesNotMatch(config, /\bserver\s*:/, 'capacitor.config.ts has a server block; the app must run with no connection');
  assert.doesNotMatch(config, /https?:\/\//, 'capacitor.config.ts names an address');
  const webDir = /webDir:\s*'([^']+)'/.exec(config)?.[1];
  assert.ok(webDir, 'capacitor.config.ts has no webDir');
  assert.match(join(shell, webDir).slice(repo.length + 1), /^apps\/web\/dist\//, 'webDir is not an output of apps/web');
});

test('the identity is typed once, in Identity.xcconfig, and Xcode and Capacitor both read it there', () => {
  for (const name of ['NDG_BUNDLE_IDENTIFIER', 'NDG_DISPLAY_NAME']) {
    assert.equal(identity.match(new RegExp(`^${name}\\s*=\\s*\\S`, 'gm'))?.length, 1, `Identity.xcconfig sets ${name} once`);
    assert.ok(config.includes(`setting('${name}')`), `capacitor.config.ts reads ${name}`);
  }
  const ids = [...project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['"$(NDG_BUNDLE_IDENTIFIER)"', '"$(NDG_BUNDLE_IDENTIFIER)"'], 'both configurations take the bundle identifier from the file');
  assert.match(plist, /<key>CFBundleDisplayName<\/key>\s*<string>\$\(NDG_DISPLAY_NAME\)<\/string>/, 'the name under the icon comes from the file');
  // Debug reads the file through debug.xcconfig, Release directly.
  assert.ok(read('ios/debug.xcconfig').includes('#include "../Identity.xcconfig"'));
  assert.match(project, /\/\* Release \*\/ = \{\s*isa = XCBuildConfiguration;\s*baseConfigurationReference = \w+ \/\* Identity\.xcconfig \*\/;/);
  // A bundle identifier is letters, digits, hyphens and dots; Capacitor's own check is stricter and refuses a hyphen.
  const id = /^NDG_BUNDLE_IDENTIFIER\s*=\s*(.+)$/m.exec(identity)![1].trim();
  assert.match(id, /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/, `"${id}" is not a bundle identifier Capacitor accepts`);
});

test('upright only on a phone, any way up on an iPad, and dark like the site', () => {
  assert.deepEqual(plistArray('UISupportedInterfaceOrientations'), ['UIInterfaceOrientationPortrait']);
  assert.equal(plistArray('UISupportedInterfaceOrientations~ipad').length, 4);
  assert.match(plist, /<key>UIUserInterfaceStyle<\/key>\s*<string>Dark<\/string>/, 'the status bar must read on the dark ground');
  assert.match(plist, /<key>UILaunchStoryboardName<\/key>\s*<string>LaunchScreen<\/string>/);
});

test('the icon is the skull at 1024 with no alpha, and the launch mark at one, two and three times its drawing', () => {
  const catalog = 'ios/App/App/Assets.xcassets';
  const icon = JSON.parse(read(`${catalog}/AppIcon.appiconset/Contents.json`)) as { images: { filename: string; size: string }[] };
  assert.deepEqual(icon.images.map((i) => i.size), ['1024x1024']);
  // Colour type 2 is RGB with no alpha channel: the App Store refuses an icon with one.
  assert.deepEqual(png(`${catalog}/AppIcon.appiconset/${icon.images[0].filename}`), { width: 1024, height: 1024, colourType: 2 });

  const skull = readFileSync(join(repo, 'apps/web/src/assets/ndg-skull-dome.svg'), 'utf8');
  const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/.exec(skull)!.map(Number);
  const launch = JSON.parse(read(`${catalog}/LaunchSkull.imageset/Contents.json`)) as { images: { filename: string; scale: string }[] };
  assert.deepEqual(launch.images.map((i) => i.scale), ['1x', '2x', '3x']);
  for (const [n, image] of launch.images.entries()) {
    const size = png(`${catalog}/LaunchSkull.imageset/${image.filename}`);
    assert.deepEqual([size.width, size.height], [width * (n + 1), height * (n + 1)], image.filename);
  }
  const storyboard = read('ios/App/App/Base.lproj/LaunchScreen.storyboard');
  assert.ok(storyboard.includes('image="LaunchSkull"') && storyboard.includes(`<image name="LaunchSkull" width="${width}" height="${height}"/>`), 'the launch screen draws the mark at its drawing\'s size');
  assert.ok(!existsSync(join(shell, catalog, 'Splash.imageset')), "Capacitor's own splash picture is back");
});

test('the taps the web source sends are ones the installed Haptics plugin answers', () => {
  const plugin = dirname(fromShell.resolve('@capacitor/haptics/package.json'));
  const swift = readFileSync(join(plugin, 'ios/Sources/HapticsPlugin/HapticsPlugin.swift'), 'utf8');
  assert.match(swift, /jsName = "Haptics"/, 'the plugin answers to another name');
  for (const [kind, [method, options]] of Object.entries(HAPTIC_CALLS)) {
    assert.ok(swift.includes(`CAPPluginMethod(name: "${method}"`), `${kind}: the plugin has no ${method}`);
    for (const [key, value] of Object.entries(options)) {
      assert.ok(swift.includes(`call.options["${key}"]`), `${kind}: ${method} reads no "${key}"`);
      assert.ok(swift.includes(`== "${value}"`), `${kind}: ${method} knows no ${key} "${value}"`);
    }
  }
  // The plugin is in the native build: Capacitor writes it into the Swift package on sync.
  assert.ok(read('ios/App/CapApp-SPM/Package.swift').includes('CapacitorHaptics'), 'the Swift package does not carry the Haptics plugin; run cap sync');
});

test('the web build\'s files are copied in by cap sync and never committed', () => {
  const ignored = read('ios/.gitignore');
  for (const generated of ['App/App/public', 'App/App/capacitor.config.json']) assert.ok(ignored.includes(generated), `${generated} is not ignored`);
});
