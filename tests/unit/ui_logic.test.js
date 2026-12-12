import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, hrefs } from '../../src/app/router.js';
import { toListItem, stepLabel, formatDate, TOTAL_STEPS } from '../../src/features/project/project_model.js';

test('مسیریاب: مسیرهای شناخته‌شده و ناشناخته', () => {
  assert.deepEqual(parseRoute(''), { name: 'home' });
  assert.deepEqual(parseRoute('#/'), { name: 'home' });
  assert.deepEqual(parseRoute('#'), { name: 'home' });
  assert.deepEqual(parseRoute('#/project/12'), { name: 'project', id: 12 });
  assert.deepEqual(parseRoute('#/project/12/'), { name: 'project', id: 12 });
  assert.deepEqual(parseRoute('#/project/12/step/5'), { name: 'wizard', id: 12, step: 5 });
  assert.deepEqual(parseRoute(hrefs.step(3, 7)), { name: 'wizard', id: 3, step: 7 });
  assert.deepEqual(parseRoute('#/diagnostics'), { name: 'diagnostics' });
  for (const bad of ['#/project/', '#/project/abc', '#/project/-1', '#/project/1/x', '#/foo', '#/project/1/step/0', '#/project/1/step/8', '#/project/1/step/x', '#/project/1/step/']) assert.equal(parseRoute(bad).name, 'notfound', bad);
  assert.deepEqual(parseRoute(hrefs.project(7)), { name: 'project', id: 7 });
});

test('مدل فهرست: فقط داده‌های موجود نمایش داده می‌شوند', () => {
  const base = { id: 3, project_name: 'چاه شمالی', customer: null, location: null, wizard_step: 1, updated_at: '2026-12-10T08:00:00.000Z' };
  assert.equal(toListItem(base).subtitle, '');
  assert.equal(toListItem({ ...base, customer: 'الف', location: 'زنجان' }).subtitle, 'الف - زنجان');
  assert.equal(toListItem({ ...base, customer: 'الف' }).subtitle, 'الف');
  assert.equal(toListItem(base).title, 'چاه شمالی');
  assert.equal(TOTAL_STEPS, 7);
  assert.equal(stepLabel(3), 'مرحله ۳ از ۷');
});

test('تاریخ شمسی نمایش داده می‌شود و تاریخ نامعتبر خالی است', () => {
  const s = formatDate('2026-12-10T08:00:00.000Z');
  assert.match(s, /۱۴۰۵/);
  assert.equal(formatDate('not a date'), '');
});
