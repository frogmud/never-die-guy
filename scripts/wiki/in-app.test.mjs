import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { inAppArtworkPlugin, resolveAssetRequest, reviewLibrary } from './in-app.mjs';

test('review artwork endpoint serves exact catalog assets and blocks traversal and symlink escapes', () => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'ndg-in-app-'));
  try {
    const root = path.join(temporary, 'library');
    fs.mkdirSync(root);
    fs.writeFileSync(path.join(root, 'flat.jpg'), 'fixture');
    fs.writeFileSync(path.join(temporary, 'outside.jpg'), 'private fixture');
    fs.symlinkSync(path.join(temporary, 'outside.jpg'), path.join(root, 'escape.jpg'));
    const inventory = { assets: [
      { id: 'good', imageFile: 'flat.jpg', thumbnailFile: 'flat.jpg' },
      { id: 'bad', imageFile: '../outside.jpg' },
      { id: 'symlink', imageFile: 'escape.jpg' },
    ] };
    assert.equal(resolveAssetRequest('/__in-app-art/good/image?cache=1', inventory, root), fs.realpathSync(path.join(root, 'flat.jpg')));
    for (const url of ['/__in-app-art/bad/image', '/__in-app-art/symlink/image', '/__in-app-art/../outside.jpg', '/__in-app-art/%2e%2e/image', '/__in-app-art/missing/image', '/__in-app-art/good/source']) {
      assert.equal(resolveAssetRequest(url, inventory, root), undefined, url);
    }
  } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
});

test('production module is empty without reading any private artwork or sources', () => {
  // This root is forbidden for private artwork. Production must not even
  // resolve it, rather than merely avoiding the final inventory read.
  const plugin = inAppArtworkPlugin({ artworkRoot: path.resolve('.') });
  plugin.configResolved({ command: 'build' });
  const result = plugin.load.call({ addWatchFile() { throw new Error('Production must not watch private review data'); } }, plugin.resolveId('virtual:ndg-in-app'));
  const data = JSON.parse(result.replace(/^export default /, '').replace(/;$/, ''));
  assert.equal(data.review, false);
  assert.deepEqual(data.assets, []);
  assert.deepEqual(data.assignments, {});
  assert.deepEqual(data.expectedSpreads, []);
});

test('review metadata routes images by ID and keeps filesystem locations out of URLs', () => {
  const result = reviewLibrary({ assets: [{ id: 'v1-001-main', imageFile: 'private/web/image.jpg', thumbnailFile: 'private/thumb.jpg', fullFile: 'private/full.png', source: 'procreate handover/source.procreate' }], assignments: { 'reader:v1-001': 'v1-001-main' }, expectedSpreads: [] });
  assert.equal(result.assets[0].image, '/__in-app-art/v1-001-main/image?v=v1-001-main');
  assert.equal(result.assets[0].thumbnail, '/__in-app-art/v1-001-main/thumbnail?v=v1-001-main');
  assert.equal(result.assets[0].fullImage, '/__in-app-art/v1-001-main/full?v=v1-001-main');
  assert.equal(result.assets[0].imageFile, undefined);
  assert.equal(result.assets[0].source, 'procreate handover/source.procreate');
});

test('private artwork HTTP endpoint enforces host, origin and catalog boundaries', { timeout: 15000 }, async t => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'ndg-in-app-http-'));
  const root = path.join(temporary, 'library');
  fs.mkdirSync(root);
  fs.writeFileSync(path.join(root, 'flat.jpg'), 'harmless image fixture');
  fs.writeFileSync(path.join(root, 'full.png'), 'harmless full-size fixture');
  fs.writeFileSync(path.join(temporary, 'outside.jpg'), 'outside fixture must stay private');
  fs.symlinkSync(path.join(temporary, 'outside.jpg'), path.join(root, 'escape.jpg'));
  const inventory = {
    assets: [
      { id: 'good', imageFile: 'flat.jpg', thumbnailFile: 'flat.jpg', fullFile: 'full.png' },
      { id: 'bad', imageFile: '../outside.jpg' },
      { id: 'symlink', imageFile: 'escape.jpg' },
    ],
    assignments: { 'reader:v1-001': 'good' }, expectedSpreads: [],
  };
  fs.writeFileSync(path.join(root, 'inventory.json'), JSON.stringify(inventory));
  const servers = [];
  t.after(async () => {
    await Promise.all(servers.filter(server => server.listening).map(server => new Promise(resolve => server.close(resolve))));
    fs.rmSync(temporary, { recursive: true, force: true });
  });

  async function startServer(allowedHosts) {
    let middleware;
    const plugin = inAppArtworkPlugin({ artworkRoot: root });
    plugin.configResolved({ command: 'serve' });
    const watched = [];
    plugin.configureServer({
      config: { server: { allowedHosts } },
      watcher: { add(file) { watched.push(file); }, on() {} },
      middlewares: { use(handler) { middleware = handler; } },
    });
    assert.deepEqual(watched, [path.join(path.resolve(root), 'inventory.json')]);
    const module = plugin.load.call({ addWatchFile(file) { assert.equal(file, watched[0]); } }, plugin.resolveId('virtual:ndg-in-app'));
    assert.match(module, /"reader:v1-001":"good"/);
    const server = http.createServer((req, res) => {
      // An earlier plugin must not accidentally grant wildcard access either.
      res.setHeader('Access-Control-Allow-Origin', '*');
      middleware(req, res, () => { res.statusCode = 418; res.end('next middleware'); });
    });
    servers.push(server);
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    return server;
  }

  function request(server, pathname = '/__in-app-art/good/image', { method = 'GET', headers = {} } = {}) {
    return new Promise((resolve, reject) => {
      const req = http.request({ hostname: '127.0.0.1', port: server.address().port, path: pathname, method, headers }, res => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { body += chunk; });
        res.once('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
        res.once('error', reject);
      });
      req.once('error', reject);
      req.setTimeout(3000, () => req.destroy(new Error('Fixture request timed out')));
      req.end();
    });
  }

  const server = await startServer(['review.example.test', '.preview.example.test']);
  const origin = `http://127.0.0.1:${server.address().port}`;
  await t.test('same-origin GET and HEAD preserve image delivery with private response headers', async () => {
    const image = await request(server, undefined, { headers: { Origin: origin } });
    assert.equal(image.status, 200);
    assert.equal(image.body, 'harmless image fixture');
    assert.equal(image.headers['content-type'], 'image/jpeg');
    assert.equal(image.headers['cross-origin-resource-policy'], 'same-origin');
    assert.equal(image.headers['cache-control'], 'private, max-age=31536000, immutable');
    assert.equal(image.headers['access-control-allow-origin'], undefined);
    const full = await request(server, '/__in-app-art/good/full');
    assert.equal(full.body, 'harmless full-size fixture');
    const head = await request(server, undefined, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(head.body, '');
    assert.equal(Number(head.headers['content-length']), Buffer.byteLength(image.body));
  });
  await t.test('hostile hosts fail even when Origin matches their host', async () => {
    const denied = await request(server, undefined, {
      headers: { Host: 'untrusted.example.test', Origin: 'http://untrusted.example.test' },
    });
    assert.equal(denied.status, 403);
    assert.equal(denied.body, 'Forbidden');
    assert.equal(denied.headers['access-control-allow-origin'], undefined);
  });
  await t.test('cross-origin, opaque-origin and cross-site browser requests fail', async () => {
    for (const headers of [
      { Origin: 'https://untrusted.example.test' },
      { Origin: 'null' },
      { 'Sec-Fetch-Site': 'cross-site' },
    ]) assert.equal((await request(server, undefined, { headers })).status, 403);
  });
  await t.test('explicit allowed hosts work while lookalikes remain blocked', async () => {
    for (const host of ['review.example.test', 'preview.example.test', 'phone.preview.example.test']) {
      assert.equal((await request(server, undefined, { headers: { Host: host, Origin: `http://${host}` } })).status, 200);
    }
    assert.equal((await request(server, undefined, { headers: { Host: 'review.example.test.attacker.test' } })).status, 403);
  });
  await t.test('Vite allowedHosts true does not disable private artwork protection', async () => {
    const broadHostServer = await startServer(true);
    assert.equal((await request(broadHostServer)).status, 200);
    assert.equal((await request(broadHostServer, undefined, { headers: { Host: 'untrusted.example.test' } })).status, 403);
  });
  await t.test('unsupported methods and non-catalog paths cannot access artwork', async () => {
    const post = await request(server, undefined, { method: 'POST' });
    assert.equal(post.status, 405);
    assert.equal(post.headers.allow, 'GET, HEAD');
    for (const pathname of ['bad/image', 'symlink/image', 'good/source', '%2e%2e/image', 'missing/image']) {
      assert.equal((await request(server, `/__in-app-art/${pathname}`)).status, 404);
    }
    assert.equal((await request(server, '/unrelated-route')).status, 418);
  });
  await t.test('a stream read error terminates only that response', { skip: process.getuid?.() === 0 }, async () => {
    const file = path.join(root, 'flat.jpg');
    fs.chmodSync(file, 0o000);
    try { await assert.rejects(request(server)); }
    finally { fs.chmodSync(file, 0o600); }
    assert.equal((await request(server)).status, 200);
  });
});
