// کش آفلاین. با تغییر هر فایل، شماره CACHE را زیاد کنید.
const CACHE = 'solar-designer-v1-1e';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'src/app/main.js', 'src/app/styles.css', 'src/app/app.js', 'src/app/router.js',
  'src/features/project/dom.js', 'src/features/project/dialogs.js', 'src/features/project/project_model.js',
  'src/features/project/project_list_view.js',
  'src/features/wizard/wizard_model.js', 'src/features/wizard/wizard_view.js',
  'src/features/wizard/steps/step1_model.js', 'src/features/wizard/steps/step1_view.js',
  'src/domain/project/project_rules.js', 'src/domain/project/usage_types.js', 'src/core/utilities/numbers.js', 'src/core/utilities/autosaver.js',
  'src/features/diagnostics/diagnostics_view.js',
  'src/database/idb.js', 'src/database/sqlite.js', 'src/database/open.js', 'src/database/db.js',
  'src/database/schema.js', 'src/database/storage.js', 'src/database/adapters/sqljs.js',
  'src/database/repositories/index.js', 'src/database/repositories/helpers.js',
  'src/database/repositories/projects.js', 'src/database/repositories/pumps.js',
  'src/database/repositories/motors.js', 'src/database/repositories/energy_systems.js',
  'src/core/errors/errors.js', 'src/core/constants/enums.js', 'src/core/validation/checks.js',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png'
];
// فایل‌های SQLite اختیاری‌اند: اگر هنوز دانلود نشده باشند، نصب Service Worker خراب نمی‌شود.
const OPTIONAL = ['vendor/sql-wasm.js', 'vendor/sql-wasm.wasm'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then(async (c) => { await c.addAll(FILES); await Promise.allSettled(OPTIONAL.map((u) => c.add(u))); })
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
    if (res.ok && new URL(e.request.url).origin === location.origin) {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy));
    }
    return res;
  })));
});
