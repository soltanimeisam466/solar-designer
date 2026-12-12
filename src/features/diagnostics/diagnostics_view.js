import { el } from '../project/dom.js';
import { idbSmokeTest } from '../../database/idb.js';
import { sqliteSmokeTest } from '../../database/sqlite.js';
import { hrefs } from '../../app/router.js';

// صفحهٔ آزمون‌ها: آزمون‌های فاز صفر و ۱-الف برای بررسی دوبارهٔ دستگاه‌ها (تغییری در رفتار آن‌ها داده نشده).
export async function renderDiagnostics(root, ctx) {
  const status = el('ul', { id: 'status' });
  const add = (t, cls) => status.append(el('li', { class: cls, text: t }));
  add(`جهت صفحه: ${document.documentElement.dir === 'rtl' ? 'راست‌چین (RTL)' : 'نامشخص'}`, 'ok');
  add(`وضعیت اتصال: ${navigator.onLine ? 'آنلاین' : 'آفلاین'}`, navigator.onLine ? 'warn' : 'ok');
  const log = el('pre', { id: 'log', text: 'هنوز آزمون نشده است' });
  const dblog = el('pre', { id: 'dblog', text: 'هنوز آزمون نشده است' });

  const run = (target, fn) => async () => {
    target.textContent = 'در حال اجرا...';
    try { target.textContent = await fn(); } catch (e) { target.textContent = `خطا: ${e.message}`; }
  };

  async function describe(prefix = '') {
    const { db, repos } = await ctx.getDb();
    const list = await repos.projects.list();
    return `${prefix}نسخهٔ ساختار پایگاه: ${db.schemaVersion()}\nتعداد پروژه‌ها: ${list.length}${list.length ? '\n' + list.map((p) => `#${p.id} ${p.project_name}`).join('\n') : ''}`;
  }

  root.replaceChildren(
    el('div', { class: 'toolbar' }, el('h2', { text: 'آزمون‌ها' }), el('a', { class: 'btn secondary', href: hrefs.home, text: 'بازگشت' })),
    el('section', { class: 'card' }, el('h2', { text: 'وضعیت' }), status),
    el('section', { class: 'card' }, el('h2', { text: 'آزمون‌ها' }),
      el('button', { id: 'btn-idb', class: 'btn', text: 'آزمون ذخیره‌سازی (IndexedDB)', onclick: run(log, idbSmokeTest) }),
      el('button', { id: 'btn-sqlite', class: 'btn', text: 'آزمون SQLite', onclick: run(log, sqliteSmokeTest) }),
      log),
    el('section', { class: 'card' }, el('h2', { text: 'پایگاه دائمی' }),
      el('button', { id: 'btn-db-create', class: 'btn', text: 'ساخت پروژه آزمایشی', onclick: run(dblog, async () => {
        const { repos } = await ctx.getDb();
        const n = (await repos.projects.list()).length + 1;
        const p = await repos.projects.create({ project_name: `پروژه آزمایشی ${n}`, latitude: 36.5, longitude: 49.5 });
        const pump = await repos.pumps.create(p.id, { pump_type: 'submersible', operating_hours: 6, sources: { operating_hours: 'manual' } });
        await repos.motors.create(pump.id, { output_power: 2.2, efficiency: 0.88, sources: { output_power: 'nameplate', efficiency: 'estimated' } });
        await repos.energySystems.setForProject(p.id, { architecture_type: 'solar' });
        return describe('پروژه با پمپ، موتور و معماری انرژی ذخیره شد.\n');
      }) }),
      el('button', { id: 'btn-db-list', class: 'btn', text: 'نمایش پروژه‌ها', onclick: run(dblog, () => describe()) }),
      el('button', { id: 'btn-db-delete', class: 'btn', text: 'حذف جدیدترین پروژه', onclick: run(dblog, async () => {
        const { repos } = await ctx.getDb();
        const [latest] = await repos.projects.list();
        if (!latest) return 'پروژه‌ای برای حذف وجود ندارد.';
        await repos.projects.remove(latest.id);
        return describe(`پروژهٔ «${latest.project_name}» با همهٔ زیرمجموعه‌هایش حذف شد.\n`);
      }) }),
      dblog));

  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
    if (!ctx.isStale()) add(reg ? 'Service Worker ثبت شد (کش آفلاین فعال است)' : 'Service Worker ثبت نشده است', reg ? 'ok' : 'bad');
  } else add('Service Worker پشتیبانی نمی‌شود (آدرس باید localhost یا HTTPS باشد)', 'bad');
}
