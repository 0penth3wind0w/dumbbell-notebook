import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import tailwindcss from '@tailwindcss/vite';

function offlineWorker(): Plugin {
  return {
    name: 'offline-worker',
    generateBundle(_options, bundle) {
      const publicFiles = [
        'manifest.webmanifest'
      ];
      const files = [...Object.keys(bundle).filter((fileName) => fileName !== 'sw.js'), ...publicFiles];
      let hash = 2166136261;
      function addToHash(value: string | Uint8Array) {
        if (typeof value === 'string') {
          for (let index = 0; index < value.length; index++) {
            hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
          }
        } else {
          for (const byte of value) hash = Math.imul(hash ^ byte, 16777619);
        }
      }
      for (const fileName of files) {
        addToHash(fileName);
        addToHash('\0');
        if (bundle[fileName]) {
          const output = bundle[fileName];
          addToHash(output.type === 'asset' ? output.source : output.code);
        }
      }
      const revision = (hash >>> 0).toString(16).padStart(8, '0');
      const worker = `
const CACHE_NAME = 'dumbbell-notebook-${revision}';
const PRECACHE_FILES = ${JSON.stringify(files)};
const APP_ROOT = new URL('./', self.registration.scope).href;
const PRECACHE_URLS = [APP_ROOT, ...PRECACHE_FILES.map((file) => new URL(file, self.registration.scope).href)];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith('dumbbell-notebook-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            return caches.open(CACHE_NAME)
              .then((cache) => cache.put(APP_ROOT, copy))
              .then(() => response);
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match(APP_ROOT)) || Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response.ok) return response;
        const copy = response.clone();
        return caches.open(CACHE_NAME)
          .then((cache) => cache.put(request, copy))
          .then(() => response);
      });
    })
  );
});
`;

      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker });
    }
  };
}

export default defineConfig({
  plugins: [tailwindcss(), offlineWorker()],
  base: './',
  oxc: {
    jsx: { runtime: 'automatic', importSource: 'preact' }
  },
  optimizeDeps: {
    // All runtime dependencies are Preact entry points.
    noDiscovery: true,
    include: ['preact', 'preact/hooks', 'preact/jsx-dev-runtime']
  }
});
