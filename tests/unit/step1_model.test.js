import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPatch, incompleteFields } from '../../src/features/wizard/steps/step1_model.js';

const current = { id: 1, project_name: 'چاه', customer: null, location: null, latitude: null, longitude: null, altitude: null, usage_type: null, user_level: 'simple' };
const same = { project_name: 'چاه', customer: '', location: '', latitude: '', longitude: '', altitude: '', usage_type: '', user_level: 'simple' };

test('فرم بدون تغییر، patch خالی و بدون خطا می‌دهد', () => {
  assert.deepEqual(buildPatch(same, current), { patch: {}, errors: {} });
});

test('فقط فیلدهای تغییرکرده در patch می‌آیند و متن‌ها تمیز می‌شوند', () => {
  const r = buildPatch({ ...same, project_name: '  چاه جدید ', customer: 'آقای الف', latitude: '۳۶٫۶۸۱۹', altitude: '1250', user_level: 'engineering' }, current);
  assert.deepEqual(r.patch, { project_name: 'چاه جدید', customer: 'آقای الف', latitude: 36.6819, altitude: 1250, user_level: 'engineering' });
  assert.deepEqual(r.errors, {});
});

test('پاک‌کردن فیلد اختیاری آن را null می‌کند و متن فقط‌فاصله null است', () => {
  const cur = { ...current, customer: 'الف', latitude: 36.5 };
  assert.deepEqual(buildPatch({ ...same, customer: '   ', latitude: '' }, cur).patch, { customer: null, latitude: null });
});

test('فیلد نامعتبر ذخیره نمی‌شود ولی فیلدهای معتبر دیگر در patch می‌مانند', () => {
  const r = buildPatch({ ...same, project_name: '', latitude: '120', longitude: 'abc', altitude: '99999', customer: 'ب' }, current);
  assert.deepEqual(r.patch, { customer: 'ب' });
  assert.deepEqual(Object.keys(r.errors).sort(), ['altitude', 'latitude', 'longitude', 'project_name']);
  assert.match(r.errors.project_name, /الزامی/);
  assert.match(r.errors.longitude, /عدد معتبر/);
});

test('مرزهای مختصات پذیرفته می‌شوند و بدون گرد کردن می‌مانند', () => {
  const r = buildPatch({ ...same, latitude: '90', longitude: '-180', altitude: '36.123456789' }, current);
  assert.deepEqual(r.patch, { latitude: 90, longitude: -180, altitude: 36.123456789 });
});

test('هشدار اطلاعات ناقص: محل و نوع کاربری', () => {
  assert.deepEqual(incompleteFields(current), ['محل پروژه', 'نوع کاربری']);
  assert.deepEqual(incompleteFields({ ...current, location: 'زنجان' }), ['نوع کاربری']);
  assert.deepEqual(incompleteFields({ ...current, location: 'زنجان', usage_type: 'باغ' }), []);
});
