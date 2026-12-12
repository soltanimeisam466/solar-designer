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
const faDigit = (k) => '۰۱۲۳۴۵۶۷۸۹'[k];
const waitStep = (k) => page.waitForFunction((d) => document.querySelector('[data-testid=step-heading]')?.textContent.startsWith(`مرحلهٔ ${d} از`), faDigit(k));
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
assert.match(await page.evaluate(() => location.hash), /^#\/project\/1\/step\/1$/); step('ساخت پروژه، رفتن به صفحهٔ پروژه، و نمایش امن متن (بدون اجرای HTML)');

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

// ---- ویزارد (گام ۱-پ) ----
await t('new-project').click(); await t('name-input').fill('ویزارد'); await t('submit').click();
await t('step-heading').waitFor();
assert.equal(await t('step-dot').count(), 7);
assert.equal(await page.locator('[aria-current=step]').textContent(), '۱');
assert.equal(await t('prev').isDisabled(), true);
assert.match(await t('step-heading').textContent(), /مرحلهٔ ۱ از ۷: مشخصات پروژه و محل اجرا/);
assert.equal(await t('in-project_name').inputValue(), 'ویزارد'); step('ویزارد با هفت مرحله باز می‌شود، «قبلی» در مرحلهٔ ۱ غیرفعال است و فرم مرحلهٔ ۱ نام پروژه را نشان می‌دهد');

await t('next').click(); await waitStep(2);
await t('next').click(); await waitStep(3);
assert.match(await t('step-heading').textContent(), /مرحلهٔ ۳ از ۷/);
await t('prev').click(); await waitStep(2);
assert.equal(await t('save-status').textContent(), 'ذخیره‌شده'); step('بعدی و قبلی بین مرحله‌ها جابه‌جا می‌شوند');

await t('step-dot').nth(3).click(); await waitStep(4);
assert.match(await t('step-body').textContent(), /پیاده‌سازی نشده/); step('مرحله‌های بدون فرم وضعیت «پیاده‌سازی نشده» را صریح می‌گویند');
await t('step-dot').nth(4).click(); await waitStep(5);
assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
await t('step-dot').nth(6).click(); await waitStep(7);
assert.equal(await t('next').isDisabled(), true); step('پرش مستقیم با دایره‌ها، «بعدی» در مرحلهٔ ۷ غیرفعال، و بدون اسکرول افقی');

await t('back').click(); await t('project-list').waitFor();
assert.match(await page.locator('.badge').first().textContent(), /مرحله ۷ از ۷/);
await t('open-project').first().click(); await t('step-heading').waitFor();
assert.match(await t('step-heading').textContent(), /مرحلهٔ ۷ از ۷/);
assert.match(await page.evaluate(() => location.hash), /\/step\/7$/); step('باز کردن دوبارهٔ پروژه به آخرین مرحلهٔ ذخیره‌شده می‌رود و فهرست آن را نشان می‌دهد');

await t('back').click(); await t('project-list').waitFor();
await page.goBack().catch(() => {});
await t('step-heading').waitFor();
await page.goBack(); await t('project-list').waitFor(); step('دکمهٔ بازگشت مرورگر حلقه نمی‌سازد');

await page.goto(url + '#/project/1/step/8'); await t('not-found').waitFor(); step('شمارهٔ مرحلهٔ نامعتبر پیام «پیدا نشد» می‌دهد');
await page.goto(url + '#/project/999/step/2'); await t('not-found').waitFor(); step('مرحلهٔ پروژهٔ ناموجود پیام «پیدا نشد» می‌دهد');

await page.goto(url); await t('empty').waitFor();
await t('new-project').click(); await t('name-input').fill('خطای ذخیره'); await t('submit').click(); await t('step-heading').waitFor();
await page.evaluate(() => { window.__failStep = true; });
await t('next').click(); await waitStep(2);
assert.match(await t('save-status').textContent(), /ذخیره نشد/);
assert.equal(await t('step-body').isVisible(), true); step('خطا در ذخیره پیام می‌دهد ولی ویزارد کار می‌کند');
await page.evaluate(() => { window.__failStep = false; });

// ---- فرم مرحلهٔ ۱ (گام ۱-ت) ----
await page.goto(url); await t('empty').waitFor();
await t('new-project').click(); await t('name-input').fill('فرم'); await t('submit').click(); await t('in-project_name').waitFor();
const row = () => page.evaluate(() => ({ ...window.__rows[0] }));
const waitRow = (fn, arg) => page.waitForFunction(`(${fn})(window.__rows[0], ${JSON.stringify(arg ?? null)})`);
assert.match(await t('incomplete').textContent(), /محل پروژه، نوع کاربری/); step('فرم مرحلهٔ ۱: نام پر است و هشدار «اطلاعات ناقص» محل و نوع کاربری را می‌گوید');

await t('in-customer').fill('آقای الف');
await waitRow((r) => r.customer === 'آقای الف');
await page.waitForFunction(() => document.querySelector('[data-testid=save-status]').textContent === 'ذخیره‌شده'); step('ذخیرهٔ خودکار بعد از تایپ، بدون دکمه');

await t('in-latitude').fill('120');
assert.match(await t('err-latitude').textContent(), /حداکثر 90/);
await page.waitForFunction(() => document.querySelector('[data-testid=save-status]').textContent.includes('خطا'));
assert.equal((await row()).latitude, null); step('مقدار نامعتبر خطا نشان می‌دهد و ذخیره نمی‌شود');

await t('in-latitude').fill('۳۶٫۶۸۱۹'); await t('in-latitude').blur();
await waitRow((r) => r.latitude === 36.6819);
assert.equal(await t('err-latitude').textContent(), '');
assert.equal(await t('in-latitude').inputValue(), '36.6819'); step('ارقام و ممیز فارسی پذیرفته و بدون گرد کردن ذخیره می‌شوند');

await t('in-project_name').fill('');
assert.match(await t('err-project_name').textContent(), /الزامی/);
await page.waitForFunction(() => document.querySelector('[data-testid=save-status]').textContent.includes('خطا'));
assert.equal((await row()).project_name, 'فرم');
assert.equal(await t('project-title').textContent(), 'فرم'); step('نام خالی رد می‌شود و عنوان و داده تغییر نمی‌کنند');
await t('in-project_name').fill('فرم نو');
await waitRow((r) => r.project_name === 'فرم نو');
await page.waitForFunction(() => document.querySelector('[data-testid=project-title]').textContent === 'فرم نو'); step('نام معتبر ذخیره و عنوان صفحه همان لحظه به‌روز می‌شود');

await t('in-longitude').fill('abc');
await t('in-location').fill('زنجان');
await t('next').click(); await waitStep(2);
assert.equal((await row()).location, 'زنجان');
assert.equal((await row()).longitude, null); step('رفتن به مرحلهٔ بعد پیش از پایان تأخیر، تغییرات معتبر را ذخیره می‌کند و فیلد نامعتبر را نه');

await t('prev').click(); await waitStep(1);
assert.equal(await t('in-customer').inputValue(), 'آقای الف');
assert.equal(await t('in-location').inputValue(), 'زنجان');
assert.equal(await t('in-latitude').inputValue(), '36.6819');
assert.equal(await t('in-longitude').inputValue(), ''); step('بازگشت به مرحلهٔ ۱ همهٔ مقدارهای ذخیره‌شده را نشان می‌دهد');

const opts = await t('in-usage_type').locator('option').allTextContents();
assert.ok(opts.includes('نیروگاه پشت‌بامی') && opts.includes('نیروگاه بزرگ') && opts.includes('آبیاری کشاورزی'));
assert.equal(await t('usage-note').textContent(), '');
await t('in-usage_type').selectOption('نیروگاه بزرگ');
await waitRow((r) => r.usage_type === 'نیروگاه بزرگ');
assert.match(await t('usage-note').textContent(), /هنوز تعریف نشده/); step('انواع کاربری شامل نیروگاه پشت‌بامی و بزرگ است و برای نیروگاه‌ها یادداشت وضعیت نشان می‌دهد');
await t('in-usage_type').selectOption('آبیاری کشاورزی');
await t('level-engineering').check();
await waitRow((r) => r.usage_type === 'آبیاری کشاورزی' && r.user_level === 'engineering');
assert.equal(await t('incomplete').textContent(), '');
assert.equal(await t('usage-note').textContent(), ''); step('نوع کاربری و سطح کاربری ذخیره می‌شوند و هشدار ناقص‌بودن محو می‌شود');

// مقدار قدیمی (متن آزاد) که در فهرست نیست حذف نمی‌شود
await page.evaluate(() => { window.__rows[0].usage_type = 'متن آزاد قدیمی'; });
await t('next').click(); await waitStep(2); await t('prev').click(); await waitStep(1);
assert.equal(await t('in-usage_type').inputValue(), 'متن آزاد قدیمی');
assert.match(await t('in-usage_type').locator('option:checked').textContent(), /مقدار قبلی/); step('مقدار قدیمی نوع کاربری که در فهرست نیست حذف نمی‌شود');
await t('in-usage_type').selectOption('آبیاری کشاورزی');
await waitRow((r) => r.usage_type === 'آبیاری کشاورزی');

await page.evaluate(() => { window.__failUpdate = true; });
await t('in-customer').fill('خطادار');
await page.waitForFunction(() => document.querySelector('[data-testid=save-status]').textContent.includes('ذخیره نشد'));
await page.evaluate(() => { window.__failUpdate = false; });
await t('in-customer').fill('خطادار ۲');
await waitRow((r) => r.customer === 'خطادار ۲'); step('خطای ذخیره پیام می‌دهد و تلاش بعدی موفق می‌شود');
assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true); step('فرم در ۳۸۰ پیکسل اسکرول افقی ندارد');

await t('back').click(); await t('project-list').waitFor();
assert.equal(await page.locator('.item-title').first().textContent(), 'فرم نو'); step('نام جدید در فهرست پروژه‌ها دیده می‌شود');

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
