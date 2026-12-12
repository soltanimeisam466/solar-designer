// نقطهٔ شروع برنامه: ثبت Service Worker، اتصال پایگاه دائمی و اجرای مسیریاب.
// هیچ فرمول مهندسی در رابط کاربری وجود ندارد.
import { startApp } from './app.js';
import { openAppDatabase } from '../database/open.js';

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

let dbPromise = null;
const getDb = () => (dbPromise ??= openAppDatabase().catch((e) => { dbPromise = null; throw e; }));
const getRepos = async () => (await getDb()).repos;

const net = document.getElementById('net');
const updateNet = () => { net.textContent = navigator.onLine ? 'آنلاین' : 'آفلاین'; net.dataset.online = String(navigator.onLine); };
window.addEventListener('online', updateNet);
window.addEventListener('offline', updateNet);
updateNet();

startApp({ root: document.getElementById('app'), getRepos, getDb });
