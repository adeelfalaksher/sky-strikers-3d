import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, unlinkSync, rmdirSync, readdirSync } from 'node:fs';

const dir = new URL('../dist/', import.meta.url);
const index = new URL('index.html', dir);
const files = [];
let html = readFileSync(index, 'utf8');
const readAsset = path => {
  if (!/^\.\/assets\/[A-Za-z0-9_.-]+$/.test(path)) throw Error('Unexpected asset: ' + path);
  files.push(new URL(path, dir));
  return readFileSync(new URL(path, dir), 'utf8');
};
let scripts = 0, styles = 0;
html = html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g, (_, path) => {
  scripts++;
  const js = readAsset(path);
  if (/<\/script/i.test(js)) throw Error('Unsafe inline script terminator');
  return '<script type="module">\n' + js + '\n</script>';
}).replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/g, (_, path) => {
  styles++;
  const css = readAsset(path);
  if (/<\/style/i.test(css)) throw Error('Unsafe inline style terminator');
  return '<style>\n' + css + '\n</style>';
});
if (scripts !== 1 || styles !== 1 || /<script\b[^>]*\bsrc=|<link\b[^>]*\brel="(?:stylesheet|modulepreload)"/i.test(html)) {
  throw Error('Build is not a single, self-contained game document');
}
const assets = new URL('assets/', dir);
if (readdirSync(assets).length !== files.length) throw Error('Unexpected additional assets in build');
const digest = createHash('sha256').update(html).digest('hex').slice(0, 20);
writeFileSync(index, html);
for (const file of files) unlinkSync(file);
rmdirSync(assets);
writeFileSync(new URL('sw.js', dir), `const PREFIX = 'sky-strikers:' + self.registration.scope + ':';
const CACHE = PREFIX + 'inline-v1-${digest}';
const INDEX = new URL('index.html', self.registration.scope).href;
const ROOT = new URL(self.registration.scope);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(new Request(INDEX, {cache:'reload'}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate' || url.origin !== ROOT.origin || (url.pathname !== ROOT.pathname && url.href.split('?')[0] !== INDEX)) return;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(INDEX, {ignoreVary:true})).then(cached => cached || fetch(event.request)));
});
`);
console.log('Self-contained offline document:', Buffer.byteLength(html), 'bytes; build', digest);
