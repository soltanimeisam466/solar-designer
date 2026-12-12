import { el } from './dom.js';

export function confirmDialog({ title, message, confirmText = 'تأیید', cancelText = 'انصراف', danger = false }) {
  return new Promise((resolve) => {
    const dlg = el('dialog', { class: 'dlg' });
    let finished = false;
    const done = (v) => { if (finished) return; finished = true; dlg.close(); dlg.remove(); resolve(v); };
    dlg.append(
      el('h2', { text: title }),
      el('p', { text: message }),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn secondary', 'data-testid': 'cancel', text: cancelText, onclick: () => done(false) }),
        el('button', { type: 'button', class: `btn${danger ? ' danger' : ''}`, 'data-testid': 'confirm', text: confirmText, onclick: () => done(true) }))
    );
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(false); }); // کلید Esc و دکمهٔ بازگشت اندروید
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** پنجرهٔ ورود یک متن. onSubmit(value) در خطا پنجره را باز نگه می‌دارد و پیام خطا را نشان می‌دهد. */
export function formDialog({ title, label, submitText, cancelText = 'انصراف', maxLength = 200, onSubmit }) {
  return new Promise((resolve) => {
    const dlg = el('dialog', { class: 'dlg' });
    const input = el('input', { type: 'text', id: 'dlg-input', maxlength: maxLength, autocomplete: 'off', 'data-testid': 'name-input' });
    const error = el('p', { class: 'error', role: 'alert', 'data-testid': 'error-msg' });
    const submit = el('button', { type: 'submit', class: 'btn', 'data-testid': 'submit', text: submitText });
    let finished = false;
    const done = (v) => { if (finished) return; finished = true; dlg.close(); dlg.remove(); resolve(v); };
    const form = el('form', { novalidate: true },
      el('h2', { text: title }),
      el('label', { for: 'dlg-input', text: label }),
      input, error,
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'btn secondary', 'data-testid': 'cancel', text: cancelText, onclick: () => done(null) }),
        submit));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      error.textContent = '';
      submit.disabled = true;
      try { done(await onSubmit(input.value)); }
      catch (err) { error.textContent = err.message; submit.disabled = false; input.focus(); }
    });
    dlg.append(form);
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
    document.body.append(dlg);
    dlg.showModal();
    input.focus();
  });
}
