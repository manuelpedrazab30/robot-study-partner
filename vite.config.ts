import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.startsWith('.') ? [] : [join(dir, e.name)],
  );

/** Genera sw.js con la lista de archivos, para que la app abra sin internet. */
const offline = (): Plugin => ({
  name: 'offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const publicFiles = walk('public');
    const files = ['./', ...Object.keys(bundle), ...publicFiles.map((f) => relative('public', f))];
    const hash = createHash('sha1');
    publicFiles.forEach((f) => hash.update(readFileSync(f)));
    hash.update(files.join());
    const version = hash.digest('hex').slice(0, 10);
    this.emitFile({
      type: 'asset',
      fileName: 'sw.js',
      source: `const CACHE='robot-${version}';
const FILES=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('robot-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));});
`,
    });
  },
});

export default defineConfig({ base: './', plugins: [offline()] });
