// فاز صفر: فقط پوسته برنامه، RTL فارسی، آفلاین‌بودن و آزمون ذخیره‌سازی.
// هیچ فرمول مهندسی در این فایل‌ها وجود ندارد.
import { idbSmokeTest } from '../database/idb.js';
import { sqliteSmokeTest } from '../database/sqlite.js';
import { openAppDatabase } from '../database/open.js';

const $ = (id) => document.getElementById(id);
const log = (t) => { $('log').textContent = t; };

function addStatus(text, cls) {
  const li = document.createElement('li');
  li.textContent = text; li.className = cls;
  $('status').appendChild(li);
}

addStatus(`جهت صفحه: ${document.documentElement.dir === 'rtl' ? 'راست‌چین (RTL)' : 'نامشخص'}`, 'ok');
addStatus(`وضعیت اتصال: ${navigator.onLine ? 'آنلاین' : 'آفلاین'}`, navigator.onLine ? 'warn' : 'ok');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(
    () => addStatus('Service Worker ثبت شد (کش آفلاین فعال می‌شود)', 'ok'),
    (e) => addStatus(`Service Worker ثبت نشد: ${e.message}`, 'bad'));
} else {
  addStatus('Service Worker پشتیبانی نمی‌شود (آدرس باید localhost یا HTTPS باشد)', 'bad');
}

$('btn-idb').onclick = async () => {
  log('در حال اجرا...');
  try { log(await idbSmokeTest()); } catch (e) { log(`خطا: ${e}`); }
};
$('btn-sqlite').onclick = async () => {
  log('در حال اجرا...');
  try { log(await sqliteSmokeTest()); } catch (e) { log(`خطا: ${e}`); }
};

// ---- فاز ۱-الف: آزمون پایگاه دائمی (فقط برای بررسی؛ رابط واقعی پروژه‌ها در ۱-ب ساخته می‌شود) ----
let dbPromise = null;
const getDb = () => (dbPromise ??= openAppDatabase().catch((e) => { dbPromise = null; throw e; }));
const dblog = (t) => { $('dblog').textContent = t; };

async function describe(prefix = '') {
  const { db, repos } = await getDb();
  const list = await repos.projects.list();
  const lines = list.map((p) => `#${p.id} ${p.project_name}`);
  return `${prefix}نسخهٔ ساختار پایگاه: ${db.schemaVersion()}\nتعداد پروژه‌ها: ${list.length}${lines.length ? '\n' + lines.join('\n') : ''}`;
}

$('btn-db-create').onclick = async () => {
  dblog('در حال اجرا...');
  try {
    const { repos } = await getDb();
    const n = (await repos.projects.list()).length + 1;
    const p = await repos.projects.create({ project_name: `پروژه آزمایشی ${n}`, latitude: 36.5, longitude: 49.5 });
    const pump = await repos.pumps.create(p.id, { pump_type: 'submersible', operating_hours: 6, sources: { operating_hours: 'manual' } });
    await repos.motors.create(pump.id, { output_power: 2.2, efficiency: 0.88, sources: { output_power: 'nameplate', efficiency: 'estimated' } });
    await repos.energySystems.setForProject(p.id, { architecture_type: 'solar' });
    dblog(await describe('پروژه با پمپ، موتور و معماری انرژی ذخیره شد.\n'));
  } catch (e) { dblog(`خطا: ${e.message}`); }
};
$('btn-db-list').onclick = async () => {
  dblog('در حال اجرا...');
  try { dblog(await describe()); } catch (e) { dblog(`خطا: ${e.message}`); }
};
$('btn-db-delete').onclick = async () => {
  dblog('در حال اجرا...');
  try {
    const { repos } = await getDb();
    const [latest] = await repos.projects.list();
    if (!latest) { dblog('پروژه‌ای برای حذف وجود ندارد.'); return; }
    await repos.projects.remove(latest.id);
    dblog(await describe(`پروژهٔ «${latest.project_name}» با همهٔ زیرمجموعه‌هایش حذف شد.\n`));
  } catch (e) { dblog(`خطا: ${e.message}`); }
};
