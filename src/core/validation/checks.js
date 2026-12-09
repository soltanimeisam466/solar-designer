import { ValidationError } from '../errors/errors.js';

const isEmpty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

export function text(field, v, { required = false, max = 500 } = {}) {
  if (isEmpty(v)) {
    if (required) throw new ValidationError(field, 'این فیلد الزامی است');
    return null;
  }
  if (typeof v !== 'string') throw new ValidationError(field, 'مقدار باید متن باشد');
  const t = v.trim();
  if (t.length > max) throw new ValidationError(field, `طول متن بیش از ${max} نویسه است`);
  return t;
}

// فقط عدد واقعی پذیرفته می‌شود. تبدیل متن (از جمله ارقام فارسی) وظیفهٔ رابط کاربری است.
export function number(field, v, { min = -Infinity, max = Infinity, minExclusive = false } = {}) {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new ValidationError(field, 'مقدار باید عدد معتبر باشد');
  if (minExclusive ? v <= min : v < min) throw new ValidationError(field, `مقدار باید ${minExclusive ? 'بیشتر از' : 'حداقل'} ${min} باشد`);
  if (v > max) throw new ValidationError(field, `مقدار باید حداکثر ${max} باشد`);
  return v;
}

export function oneOf(field, v, allowed, { required = false } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) throw new ValidationError(field, 'این فیلد الزامی است');
    return null;
  }
  if (!allowed.includes(v)) throw new ValidationError(field, `مقدار مجاز نیست (مجاز: ${allowed.join('، ')})`);
  return v;
}

export function plainObject(field, v) {
  if (v === undefined || v === null) return {};
  if (typeof v !== 'object' || Array.isArray(v)) throw new ValidationError(field, 'مقدار باید یک شیء باشد');
  try { JSON.stringify(v); } catch { throw new ValidationError(field, 'مقدار قابل ذخیره نیست'); }
  return v;
}
