// انواع کاربری پروژه. مقدار ذخیره‌شده در پایگاه داده همان متن فارسی است (بدون نیاز به مهاجرت پایگاه).
// kind برای تصمیم‌های بعدی نرم‌افزار است: water_pumping | rooftop | utility | other
export const USAGE_TYPES = [
  { value: 'آبیاری کشاورزی', kind: 'water_pumping' },
  { value: 'باغ', kind: 'water_pumping' },
  { value: 'دامداری', kind: 'water_pumping' },
  { value: 'آب شرب', kind: 'water_pumping' },
  { value: 'نیروگاه پشت‌بامی', kind: 'rooftop' },
  { value: 'نیروگاه بزرگ', kind: 'utility' },
  { value: 'سایر', kind: 'other' }
];

/** نوع کلی پروژه از روی مقدار ذخیره‌شده؛ مقدار قدیمی یا ناشناخته 'other' است و خالی null. */
export function usageKind(value) {
  if (value === null || value === undefined || value === '') return null;
  return USAGE_TYPES.find((u) => u.value === value)?.kind ?? 'other';
}

/** یادداشتی که برای پروژه‌های غیر از پمپاژ آب نشان داده می‌شود (جریان طراحی آن‌ها هنوز تعریف نشده). */
export function usageNote(value) {
  const kind = usageKind(value);
  if (kind === 'rooftop' || kind === 'utility') {
    return 'نوع پروژه ثبت شد، ولی جریان طراحی نیروگاه پشت‌بامی و بزرگ هنوز تعریف نشده است. مرحله‌های ۲ تا ۷ فعلاً برای پروژه‌های پمپاژ آب طراحی شده‌اند.';
  }
  return '';
}
