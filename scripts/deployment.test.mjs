import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { request } from 'node:http';
import { spawn } from 'node:child_process';
import test from 'node:test';
import { createStaticServer } from './serve.mjs';

test('production server serves the built site and handles routing, cache and private paths', async t => {
  const server = createStaticServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const home = await fetch(origin);
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /^text\/html/);
  const html = await home.text();
  assert.match(html, /Saúde mental,/);
  assert.match(html, /<span>TDAH<\/span>/);
  const head = await fetch(origin, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.equal(Number(head.headers.get('content-length')), Buffer.byteLength(html));
  const cached = await fetch(origin, { headers: { 'If-None-Match': home.headers.get('etag') } });
  assert.equal(cached.status, 304);
  const directory = await fetch(origin + '/blog?tema=Terapia', { redirect: 'manual' });
  assert.equal(directory.status, 308);
  assert.equal(directory.headers.get('location'), '/blog/?tema=Terapia');
  for (const path of ['/blog/', '/blog/primeira-sessao-de-terapia/index.html', '/duvidas.html', '/privacidade.html']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), /^text\/html/);
    await response.arrayBuffer();
  }
  const image = await fetch(origin + '/assets/forest-light.webp');
  assert.equal(image.headers.get('content-type'), 'image/webp');
  const imageBytes = Buffer.from(await image.arrayBuffer());
  assert.equal(imageBytes.subarray(0, 4).toString(), 'RIFF');
  assert.equal(imageBytes.subarray(8, 12).toString(), 'WEBP');
  const css = await fetch(origin + '/assets/neko.css');
  assert.match(css.headers.get('content-type'), /^text\/css/);
  assert.match(await css.text(), /--nk-light-blue:#c5dbf4/);
  for (const path of ['/missing-page', '/content/site.json', '/templates/home.html', '/package.json', '/index.original.html', '/.git/config']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404, path);
    assert.match(await response.text(), /Vamos encontrar/);
  }
  const post = await fetch(origin, { method: 'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
  await post.text();
  const invalid = await fetch(origin + '/%ZZ');
  assert.equal(invalid.status, 400);
  await invalid.text();
  const traversal = await new Promise((resolve, reject) => {
    const req = request(origin, { path: '/%2e%2e%2fpackage.json' }, response => { response.resume(); resolve(response.statusCode); });
    req.on('error', reject);
    req.end();
  });
  assert.equal(traversal, 404);
});

test('production entry point honors the hosting PORT and binds publicly', async t => {
  const child = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: new URL('../', import.meta.url), env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  t.after(() => { child.kill(); });
  const address = await new Promise((resolve, reject) => {
    let text = '';
    const timer = setTimeout(() => reject(new Error('Server did not start')), 5000);
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => { clearTimeout(timer); reject(new Error(`Server exited early: ${code}`)); });
    child.stdout.on('data', chunk => {
      text += chunk;
      const match = text.match(/http:\/\/0\.0\.0\.0:(\d+)/);
      if (match) { clearTimeout(timer); resolve(`http://127.0.0.1:${match[1]}`); }
    });
  });
  const response = await fetch(address);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Vitor Casale/);
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.scripts.build, 'node scripts/build.mjs');
  assert.equal(pkg.scripts.start, 'node scripts/serve.mjs');
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.equal(vercel.outputDirectory, 'dist');
});
