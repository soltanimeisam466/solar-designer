import { faNumber } from '../project/project_model.js';

// عنوان مرحله‌ها طبق بخش ۶.۳ سند. status: ساخته‌شدن فرم در همین فاز یا فاز بعد.
export const STEPS = [
  { n: 1, title: 'مشخصات پروژه و محل اجرا', note: 'فرم این مرحله در گام ۱-ت ساخته می‌شود.' },
  { n: 2, title: 'مشخصات پمپ و موتور', note: 'فرم این مرحله در گام ۱-ث ساخته می‌شود.' },
  { n: 3, title: 'انتخاب معماری تأمین انرژی', note: 'فرم این مرحله در گام ۱-ج ساخته می‌شود.' },
  { n: 4, title: 'مشخصات و انتخاب تجهیزات', note: 'این مرحله در فاز ۳ (کاتالوگ تجهیزات) ساخته می‌شود.' },
  { n: 5, title: 'تنظیمات طراحی و استانداردها', note: 'این مرحله در فازهای بعد ساخته می‌شود.' },
  { n: 6, title: 'نتایج محاسبات', note: 'این مرحله در فازهای ۲ و ۴ (موتور محاسبات) ساخته می‌شود.' },
  { n: 7, title: 'گزارش نهایی و نقشه تک‌خطی', note: 'این مرحله در فاز ۶ (گزارش و نقشه) ساخته می‌شود.' }
];
export const TOTAL = STEPS.length;

export const stepHref = (projectId, n) => `#/project/${projectId}/step/${n}`;
export const stepOf = (n) => STEPS[n - 1] ?? null;
export const nextStep = (n) => (n < TOTAL ? n + 1 : null);
export const prevStep = (n) => (n > 1 ? n - 1 : null);
export const stepHeading = (n) => `مرحلهٔ ${faNumber(n)} از ${faNumber(TOTAL)}: ${stepOf(n).title}`;
