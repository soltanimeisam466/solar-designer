// آزمون جریان رابط کاربری با Playwright (فقط در محیط توسعه؛ برای کاربر نهایی لازم نیست).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';

const root = new URL('../../', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try { const b = await readFile(join(root, p)); res.writeHead(200, { 'content-type': (types[extname(p)] ?? 'application/octet-stream') + '; charset=utf-8' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/tests/browser/harness.html`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 380, height: 740 }, locale: 'fa-IR' });
const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const t = (id) => page.getByTestId(id);
let n = 0; const step = (s) => console.log(`ok ${++n} - ${s}`);

await page.goto(url);
await t('empty').waitFor(); step('فهرست خالی پیام «هنوز پروژه‌ای ندارید» را نشان می‌دهد');
assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl');

await t('new-project').click();
await t('name-input').waitFor();
await t('submit').click();
assert.match(await t('error-msg').textContent(), /الزامی/);
assert.ok(await t('name-input').isVisible()); step('نام خالی رد می‌شود و پنجره باز می‌ماند');

await t('cancel').click();
assert.equal(await t('name-input').count(), 0);
assert.equal(await page.evaluate(() => location.hash), ''); step('انصراف پروژه نمی‌سازد');

await t('new-project').click();
await t('name-input').fill('<b>چاه</b> شمالی');
await t('name-input').press('Enter');
await t('project-title').waitFor();
assert.equal(await t('project-title').textContent(), '<b>چاه</b> شمالی');
assert.equal(await page.locator('h2 b').count(), 0);
assert.match(await page.evaluate(() => location.hash), /^#\/project\/1$/); step('ساخت پروژه، رفتن به صفحهٔ پروژه، و نمایش امن متن (بدون اجرای HTML)');

await t('back').click();
await t('project-list').waitFor();
assert.equal(await t('project-item').count(), 1); step('بازگشت و دیدن پروژه در فهرست');

await t('new-project').click(); await t('name-input').fill('چاه جنوبی'); await t('submit').click();
await t('project-title').waitFor(); await t('back').click(); await t('project-list').waitFor();
const titles = await page.locator('.item-title').allTextContents();
assert.deepEqual(titles, ['چاه جنوبی', '<b>چاه</b> شمالی']); step('جدیدترین پروژه بالای فهرست است');

assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true); step('در عرض ۳۸۰ پیکسل اسکرول افقی ندارد');

await t('delete-project').first().click();
assert.match(await page.locator('dialog .dlg, dialog').first().textContent(), /چاه جنوبی/);
await t('cancel').click();
assert.equal(await t('project-item').count(), 2); step('انصراف از حذف، پروژه را نگه می‌دارد');

await t('delete-project').first().click(); await t('confirm').click();
await page.waitForFunction(() => document.querySelectorAll('[data-testid=project-item]').length === 1);
assert.deepEqual(await page.locator('.item-title').allTextContents(), ['<b>چاه</b> شمالی']); step('حذف با تأیید فقط همان پروژه را حذف می‌کند');

await t('delete-project').first().click(); await t('confirm').click();
await t('empty').waitFor(); step('با حذف آخرین پروژه دوباره حالت خالی نمایش داده می‌شود');

await page.goto(url + '#/project/999'); await t('not-found').waitFor(); step('پروژهٔ ناموجود پیام «پیدا نشد» می‌دهد');
await page.goto(url + '#/nope'); await t('not-found').waitFor(); step('مسیر ناشناخته پیام «صفحه پیدا نشد» می‌دهد');

await page.goto(url); await t('empty').waitFor();
await page.evaluate(() => { location.hash = '#/x'; });
await t('not-found').waitFor();
await page.evaluate(() => { window.__failNext = true; location.hash = '#/'; });
await t('load-error').waitFor();
assert.match(await page.locator('.error').first().textContent(), /SQLite نصب نشده/);
await t('retry').click(); await t('empty').waitFor(); step('خطای بارگذاری پایگاه پیام می‌دهد و «تلاش دوباره» کار می‌کند');

assert.deepEqual(errors, []); step('هیچ خطای کنسول یا صفحه‌ای نبود');
await browser.close(); server.close();
