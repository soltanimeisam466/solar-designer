const DIGITS = { '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

/**
 * تبدیل متن واردشده توسط کاربر به عدد.
 * پذیرفته: ارقام فارسی/عربی، ممیز «٫» یا «.» یا «,»، جداکنندهٔ هزارگان «٬»، منفی «-» یا «−».
 * خروجی: { ok:true, value:number|null } (null یعنی خالی) یا { ok:false }.
 */
export function parseLocaleNumber(input) {
  if (input === null || input === undefined) return { ok: true, value: null };
  if (typeof input === 'number') return Number.isFinite(input) ? { ok: true, value: input } : { ok: false };
  let t = String(input).trim();
  if (t === '') return { ok: true, value: null };
  t = t.replace(/[۰-۹٠-٩]/g, (d) => DIGITS[d]).replace(/٬/g, '').replace(/٫/g, '.').replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (t.includes('.') && t.includes(',')) t = t.replace(/,/g, '');   // «1,234.5»: کاما هزارگان است
  else t = t.replace(',', '.');                                      // «36,5»: کاما ممیز اعشار است
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return { ok: false };
  const value = Number(t);
  return Number.isFinite(value) ? { ok: true, value } : { ok: false };
}
