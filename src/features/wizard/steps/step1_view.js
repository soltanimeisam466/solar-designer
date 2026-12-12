import { el } from '../../project/dom.js';
import { createAutosaver } from '../../../core/utilities/autosaver.js';
import { buildPatch, incompleteFields, FIELD_LABELS, FORM_FIELDS, NUMERIC_FIELDS } from './step1_model.js';
import { parseLocaleNumber } from '../../../core/utilities/numbers.js';

const USAGE_SUGGESTIONS = ['آبیاری کشاورزی', 'باغ', 'دامداری', 'آب شرب', 'سایر'];
const UNITS = { latitude: '° (درجه)', longitude: '° (درجه)', altitude: 'm (متر)' };
const HINTS = {
  latitude: 'درجهٔ اعشاری، از منفی ۹۰ تا مثبت ۹۰ (مثلاً 36.68)',
  longitude: 'درجهٔ اعشاری، از منفی ۱۸۰ تا مثبت ۱۸۰ (مثلاً 48.5)',
  altitude: 'اختیاری؛ در صورت دسترسی'
};

/** فرم مرحلهٔ ۱: مشخصات پروژه و محل اجرا، با ذخیرهٔ خودکار. */
export function renderProjectInfoStep(container, { project, repos, setStatus, setTitle, onLeave }) {
  let saved = { ...project };
  let hasErrors = false;
  const inputs = {}; const errEls = {};

  const field = (name, { hint, unit, list, optional } = {}) => {
    const numeric = NUMERIC_FIELDS.includes(name);
    const input = el('input', {
      type: 'text', id: `f-${name}`, name, 'data-testid': `in-${name}`, autocomplete: 'off', list,
      inputmode: numeric ? 'decimal' : null, dir: numeric ? 'ltr' : null,
      value: saved[name] ?? '', 'aria-describedby': `e-${name}`
    });
    inputs[name] = input;
    errEls[name] = el('p', { class: 'field-error', id: `e-${name}`, role: 'alert', 'data-testid': `err-${name}` });
    return el('div', { class: 'field' },
      el('label', { for: `f-${name}`, text: `${FIELD_LABELS[name]}${optional ? ' (اختیاری)' : ''}` }),
      el('div', { class: 'input-row' }, input, unit ? el('span', { class: 'unit', text: unit }) : null),
      hint ? el('p', { class: 'hint', text: hint }) : null,
      errEls[name]);
  };

  const radios = ['simple', 'engineering'].map((v) => el('label', { class: 'radio' },
    el('input', { type: 'radio', name: 'user_level', value: v, checked: saved.user_level === v, 'data-testid': `level-${v}` }),
    v === 'simple' ? 'ساده (مناسب کاربر غیرمتخصص)' : 'مهندسی (نمایش همهٔ پارامترها)'));

  const incompleteBox = el('p', { class: 'warn', 'data-testid': 'incomplete' });

  const form = el('form', { class: 'card step-form', novalidate: true, onsubmit: (e) => e.preventDefault() },
    field('project_name'),
    field('customer', { optional: true }),
    field('location'),
    el('datalist', { id: 'usage-list' }, USAGE_SUGGESTIONS.map((u) => el('option', { value: u }))),
    field('usage_type', { list: 'usage-list' }),
    el('div', { class: 'row' }, field('latitude', { unit: UNITS.latitude, hint: HINTS.latitude, optional: true }), field('longitude', { unit: UNITS.longitude, hint: HINTS.longitude, optional: true })),
    field('altitude', { unit: UNITS.altitude, hint: HINTS.altitude, optional: true }),
    el('p', { class: 'muted', text: 'بدون مختصات، محاسبات وابسته به محل فقط به‌صورت مشروط قابل انجام است.' }),
    el('fieldset', { class: 'field' }, el('legend', { text: FIELD_LABELS.user_level }), radios),
    incompleteBox);

  const refreshIncomplete = () => {
    const missing = incompleteFields(saved);
    incompleteBox.textContent = missing.length ? `اطلاعات ناقص: ${missing.join('، ')} هنوز وارد نشده است.` : '';
  };

  const readValues = () => {
    const v = {};
    for (const f of FORM_FIELDS) if (f !== 'user_level') v[f] = inputs[f].value;
    v.user_level = radios.map((r) => r.querySelector('input')).find((i) => i.checked)?.value;
    return v;
  };
  const showErrors = (errors) => {
    hasErrors = Object.keys(errors).length > 0;
    for (const f of FORM_FIELDS) {
      if (f === 'user_level') continue;
      errEls[f].textContent = errors[f] ?? '';
      inputs[f].setAttribute('aria-invalid', errors[f] ? 'true' : 'false');
    }
  };

  const save = async () => {
    const { patch, errors } = buildPatch(readValues(), saved);
    showErrors(errors);
    if (Object.keys(patch).length) {
      saved = await repos.projects.update(saved.id, patch);
      if ('project_name' in patch) setTitle(saved.project_name);
    }
    refreshIncomplete();
  };

  const autosaver = createAutosaver({
    save,
    onStatus: (s, e) => {
      if (s === 'pending') setStatus('در حال ثبت تغییرات...', 'muted');
      else if (s === 'saving') setStatus('در حال ذخیره...', 'muted');
      else if (s === 'saved') hasErrors ? setStatus('فیلدهای دارای خطا ذخیره نشدند؛ آن‌ها را اصلاح کنید.', 'warn') : setStatus('ذخیره‌شده', 'muted');
      else if (s === 'error') setStatus(`ذخیره نشد: ${e.message}`, 'error');
    }
  });

  const changed = () => { showErrors(buildPatch(readValues(), saved).errors); autosaver.touch(); };
  for (const f of FORM_FIELDS) if (f !== 'user_level') inputs[f].addEventListener('input', changed);
  for (const r of radios) r.querySelector('input').addEventListener('change', changed);
  for (const f of NUMERIC_FIELDS) {
    inputs[f].addEventListener('change', () => { // هنگام ترک فیلد، عدد معتبر به شکل استاندارد نوشته می‌شود
      const r = parseLocaleNumber(inputs[f].value);
      if (r.ok && r.value !== null) inputs[f].value = String(r.value);
    });
  }

  const onHide = () => { if (document.visibilityState === 'hidden') autosaver.flush(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onHide);
  onLeave(async () => {
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', onHide);
    await autosaver.flush();
    autosaver.dispose();
  });

  container.replaceChildren(form);
  refreshIncomplete();
  setStatus('ذخیره‌شده', 'muted');
}
