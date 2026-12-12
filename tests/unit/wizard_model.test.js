import test from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, TOTAL, stepHref, stepOf, nextStep, prevStep, stepHeading } from '../../src/features/wizard/wizard_model.js';
import { parseRoute } from '../../src/app/router.js';

test('ویزارد: هفت مرحله با عنوان‌های بخش ۶.۳ سند', () => {
  assert.equal(TOTAL, 7);
  assert.deepEqual(STEPS.map((s) => s.n), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(stepOf(1).title, 'مشخصات پروژه و محل اجرا');
  assert.equal(stepOf(7).title, 'گزارش نهایی و نقشه تک‌خطی');
  assert.equal(stepOf(0), null);
  assert.equal(stepOf(8), null);
  for (const s of STEPS) assert.ok(s.note.length > 0, 'هر مرحله وضعیت پیاده‌سازی را صریح می‌گوید');
});

test('ویزارد: بعدی و قبلی در مرزها', () => {
  assert.equal(prevStep(1), null);
  assert.equal(nextStep(7), null);
  assert.equal(nextStep(1), 2);
  assert.equal(prevStep(7), 6);
  for (let n = 1; n <= 7; n++) { const next = nextStep(n); if (next) assert.equal(prevStep(next), n); }
});

test('ویزارد: آدرس مرحله با مسیریاب سازگار است و عنوان فارسی دارد', () => {
  for (let n = 1; n <= 7; n++) assert.deepEqual(parseRoute(stepHref(42, n)), { name: 'wizard', id: 42, step: n });
  assert.equal(stepHeading(3), 'مرحلهٔ ۳ از ۷: انتخاب معماری تأمین انرژی');
});
