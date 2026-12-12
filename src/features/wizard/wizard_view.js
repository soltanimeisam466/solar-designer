import { el } from '../project/dom.js';
import { errorBox } from '../project/project_list_view.js';
import { faNumber } from '../project/project_model.js';
import { hrefs } from '../../app/router.js';
import { STEPS, stepHref, stepOf, nextStep, prevStep, stepHeading } from './wizard_model.js';

const backLink = () => el('a', { class: 'btn secondary', href: hrefs.home, 'data-testid': 'back', text: 'بازگشت به فهرست' });
const notFound = (root) => root.replaceChildren(el('div', { class: 'card', 'data-testid': 'not-found' }, el('p', { text: 'این پروژه پیدا نشد (ممکن است حذف شده باشد).' }), backLink()));

/** باز کردن پروژه: رفتن به آخرین مرحلهٔ ذخیره‌شده (جایگزین تاریخچه، تا دکمهٔ بازگشت حلقه نسازد). */
export async function renderWizardEntry(root, ctx, id) {
  root.replaceChildren(el('p', { class: 'muted', text: 'در حال بارگذاری...' }));
  let project;
  try { project = await (await ctx.getRepos()).projects.get(id); }
  catch (e) { if (!ctx.isStale()) root.replaceChildren(errorBox(e.message, () => renderWizardEntry(root, ctx, id))); return; }
  if (ctx.isStale()) return;
  if (!project) return notFound(root);
  ctx.replace(stepHref(id, project.wizard_step));
}

// نمای هر مرحله. گام‌های ۱-ت تا ۱-ج این جدول را با فرم‌های واقعی پر می‌کنند.
function renderStepBody(n) {
  return el('div', { class: 'card', 'data-testid': 'step-body' },
    el('p', { class: 'warn', text: 'وضعیت: پیاده‌سازی نشده.' }),
    el('p', { class: 'muted', text: stepOf(n).note }));
}

export async function renderWizard(root, ctx, id, n) {
  root.replaceChildren(el('p', { class: 'muted', text: 'در حال بارگذاری...' }));
  let repos; let project;
  try { repos = await ctx.getRepos(); project = await repos.projects.get(id); }
  catch (e) { if (!ctx.isStale()) root.replaceChildren(errorBox(e.message, () => renderWizard(root, ctx, id, n))); return; }
  if (ctx.isStale()) return;
  if (!project) return notFound(root);

  // ذخیرهٔ خودکار موقعیت: مرحلهٔ جاری همیشه ذخیره می‌شود تا با بازگشت به پروژه همان‌جا ادامه دهیم.
  let saveStatus = 'ذخیره‌شده'; let saveFailed = false;
  if (project.wizard_step !== n) {
    try { await repos.projects.setWizardStep(id, n); }
    catch (e) { saveStatus = `ذخیره نشد: ${e.message}`; saveFailed = true; }
    if (ctx.isStale()) return;
  }

  const prev = prevStep(n); const next = nextStep(n);
  const nav = (label, target, testid) => (target
    ? el('a', { class: 'btn', href: stepHref(id, target), 'data-testid': testid, text: label })
    : el('button', { type: 'button', class: 'btn', disabled: true, 'data-testid': testid, text: label }));

  root.replaceChildren(
    el('div', { class: 'toolbar' },
      el('h2', { 'data-testid': 'project-title', text: project.project_name }),
      backLink()),
    el('nav', { class: 'stepper', 'aria-label': 'مرحله‌ها' }, STEPS.map((s) =>
      el('a', {
        href: stepHref(id, s.n), class: `dot${s.n === n ? ' current' : ''}`, 'data-testid': 'step-dot',
        'aria-label': `مرحله ${faNumber(s.n)}: ${s.title}`, 'aria-current': s.n === n ? 'step' : null, text: faNumber(s.n)
      }))),
    el('h3', { class: 'step-title', 'data-testid': 'step-heading', text: stepHeading(n) }),
    renderStepBody(n),
    el('div', { class: 'wizard-nav' },
      nav('مرحلهٔ قبلی', prev, 'prev'),
      el('span', { class: saveFailed ? 'error' : 'muted', 'data-testid': 'save-status', text: saveStatus }),
      nav('مرحلهٔ بعدی', next, 'next')));
}
