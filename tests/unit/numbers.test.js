import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLocaleNumber as p } from '../../src/core/utilities/numbers.js';

test('تبدیل عدد: لاتین، فارسی، عربی و ممیزهای مختلف', () => {
  assert.deepEqual(p('36.5'), { ok: true, value: 36.5 });
  assert.deepEqual(p('۳۶٫۵'), { ok: true, value: 36.5 });
  assert.deepEqual(p('٣٦٫٥'), { ok: true, value: 36.5 });
  assert.deepEqual(p('36,5'), { ok: true, value: 36.5 });
  assert.deepEqual(p('1,234.5'), { ok: true, value: 1234.5 });
  assert.deepEqual(p('۱٬۲۵۰'), { ok: true, value: 1250 });
  assert.deepEqual(p('-12.25'), { ok: true, value: -12.25 });
  assert.deepEqual(p('−۱۲'), { ok: true, value: -12 });
  assert.deepEqual(p('.5'), { ok: true, value: 0.5 });
  assert.deepEqual(p('36.'), { ok: true, value: 36 });
  assert.deepEqual(p('  ۴۹٫۱۲۳۴۵۶۷۸۹  '), { ok: true, value: 49.123456789 });
});

test('تبدیل عدد: خالی یعنی null و ورودی نامعتبر رد می‌شود', () => {
  for (const e of ['', '   ', null, undefined]) assert.deepEqual(p(e), { ok: true, value: null });
  for (const bad of ['abc', '1e3', '1.2.3', '--1', '12abc', '٫', '-', 'Infinity', '0x10']) assert.equal(p(bad).ok, false, bad);
  assert.deepEqual(p(5), { ok: true, value: 5 });
  assert.equal(p(NaN).ok, false);
});
