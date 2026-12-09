import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('صفحه اصلی فارسی و راست‌چین است', () => {
  const html = read('index.html');
  assert.match(html, /<html lang="fa" dir="rtl">/);
});

test('manifest معتبر است و آیکن‌ها وجود دارند', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.dir, 'rtl');
  assert.equal(m.display, 'standalone');
  for (const i of m.icons) assert.ok(existsSync(new URL(i.src, root)), i.src);
});

test('همه فایل‌های کش Service Worker وجود دارند', () => {
  const sw = read('sw.js');
  const list = [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const f of list) if (f !== './') assert.ok(existsSync(new URL(f, root)), f);
});

test('فرمول مهندسی در رابط کاربری نیست (بررسی ساده واژه‌ها)', () => {
  const ui = read('src/app/main.js');
  assert.doesNotMatch(ui, /PSH|Math\.sqrt\(3\)/);
});
