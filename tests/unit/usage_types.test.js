import test from 'node:test';
import assert from 'node:assert/strict';
import { USAGE_TYPES, usageKind, usageNote } from '../../src/domain/project/usage_types.js';

test('انواع کاربری: نیروگاه پشت‌بامی و نیروگاه بزرگ اضافه شده‌اند', () => {
  const values = USAGE_TYPES.map((u) => u.value);
  for (const v of ['آبیاری کشاورزی', 'باغ', 'دامداری', 'آب شرب', 'نیروگاه پشت‌بامی', 'نیروگاه بزرگ', 'سایر']) assert.ok(values.includes(v), v);
  assert.equal(new Set(values).size, values.length);
});

test('نوع کلی پروژه از مقدار ذخیره‌شده', () => {
  assert.equal(usageKind('آبیاری کشاورزی'), 'water_pumping');
  assert.equal(usageKind('نیروگاه پشت‌بامی'), 'rooftop');
  assert.equal(usageKind('نیروگاه بزرگ'), 'utility');
  assert.equal(usageKind('یک متن آزاد قدیمی'), 'other');
  assert.equal(usageKind(null), null);
  assert.equal(usageKind(''), null);
});

test('یادداشت جریان طراحی فقط برای نیروگاه‌ها نمایش داده می‌شود', () => {
  assert.match(usageNote('نیروگاه پشت‌بامی'), /هنوز تعریف نشده/);
  assert.match(usageNote('نیروگاه بزرگ'), /مرحله‌های ۲ تا ۷/);
  for (const v of ['آبیاری کشاورزی', 'سایر', '', null, 'متن قدیمی']) assert.equal(usageNote(v), '');
});
