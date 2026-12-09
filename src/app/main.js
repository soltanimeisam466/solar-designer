// فاز صفر: فقط پوسته برنامه، RTL فارسی، آفلاین‌بودن و آزمون ذخیره‌سازی.
// هیچ فرمول مهندسی در این فایل‌ها وجود ندارد.
import { idbSmokeTest } from '../database/idb.js';
import { sqliteSmokeTest } from '../database/sqlite.js';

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
