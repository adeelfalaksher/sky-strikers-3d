import { defineConfig } from 'vite';
export default defineConfig({base:'./',build:{target:'es2022',chunkSizeWarningLimit:950},server:{port:5173},plugins:[{
 name:'offline-booth',generateBundle(_options,bundle){
 const files=['./','./index.html',...Object.keys(bundle).filter(x=>x!=='index.html').map(x=>'./'+x)];
 const version='sky-strikers-'+Object.keys(bundle).join('-').replace(/[^a-zA-Z0-9-]/g,'').slice(0,110);
 this.emitFile({type:'asset',fileName:'sw.js',source:`const CACHE=${JSON.stringify(version)},FILES=${JSON.stringify(files)};self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sky-strikers-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;if(e.request.mode==='navigate'){e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('index.html',self.registration.scope).href)).then(cached=>cached||fetch(e.request)));return}e.respondWith(caches.match(e.request).then(x=>x||fetch(e.request)));});`});
 }
}]});
