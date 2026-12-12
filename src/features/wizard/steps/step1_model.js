import { PROJECT_RULES } from '../../../domain/project/project_rules.js';
import { parseLocaleNumber } from '../../../core/utilities/numbers.js';
import { ValidationError } from '../../../core/errors/errors.js';

export const FIELD_LABELS = {
  project_name: 'نام پروژه', customer: 'نام کارفرما', location: 'محل پروژه',
  latitude: 'عرض جغرافیایی', longitude: 'طول جغرافیایی', altitude: 'ارتفاع از سطح دریا',
  usage_type: 'نوع کاربری', user_level: 'سطح کاربری نرم‌افزار'
};
export const FORM_FIELDS = Object.keys(FIELD_LABELS);
export const NUMERIC_FIELDS = ['latitude', 'longitude', 'altitude'];

/**
 * values: متن خام فرم. current: رکورد ذخیره‌شده.
 * خروجی: patch فقط شامل فیلدهای معتبر و تغییرکرده؛ errors برای فیلدهای نامعتبر (که ذخیره نمی‌شوند).
 */
export function buildPatch(values, current) {
  const patch = {}; const errors = {};
  for (const f of FORM_FIELDS) {
    let v = values[f];
    if (NUMERIC_FIELDS.includes(f)) {
      const r = parseLocaleNumber(v);
      if (!r.ok) { errors[f] = 'عدد معتبر وارد کنید (مثلاً 36.5)'; continue; }
      v = r.value;
    }
    let clean;
    try { clean = PROJECT_RULES[f](v); }
    catch (e) { if (e instanceof ValidationError) { errors[f] = e.message; continue; } throw e; }
    if (clean !== current[f]) patch[f] = clean;
  }
  return { patch, errors };
}

/** فیلدهای مهمی که هنوز خالی‌اند (هشدار «اطلاعات ناقص»؛ مانع ادامه نیست). */
export function incompleteFields(project) {
  return ['location', 'usage_type'].filter((f) => !project[f]).map((f) => FIELD_LABELS[f]);
}
