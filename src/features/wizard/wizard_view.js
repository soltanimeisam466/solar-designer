import { el } from '../project/dom.js';
import { errorBox } from '../project/project_list_view.js';
import { faNumber } from '../project/project_model.js';
import { hrefs } from '../../app/router.js';
import { STEPS, stepHref, stepOf, nextStep, prevStep, stepHeading } from './wizard_model.js';
import { renderProjectInfoStep } from './steps/step1_view.js';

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

// مرحله‌هایی که فرم واقعی دارند. بقیه تا ساخته‌شدن، وضعیت «پیاده‌سازی نشده» را نشان می‌دهند.
const STEP_VIEWS = { 1: renderProjectInfoStep };

function placeholderBody(n) {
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
  let initialStatus = 'ذخیره‌شده'; let initialFailed = false;
  if (project.wizard_step !== n) {
    try { await repos.projects.setWizardStep(id, n); }
    catch (e) { initialStatus = `ذخیره نشد: ${e.message}`; initialFailed = true; }
    if (ctx.isStale()) return;
  }

  const prev = prevStep(n); const next = nextStep(n);
  const nav = (label, target, testid) => (target
    ? el('a', { class: 'btn', href: stepHref(id, target), 'data-testid': testid, text: label })
    : el('button', { type: 'button', class: 'btn', disabled: true, 'data-testid': testid, text: label }));

  const titleEl = el('h2', { 'data-testid': 'project-title', text: project.project_name });
  const statusEl = el('span', { class: initialFailed ? 'error' : 'muted', 'data-testid': 'save-status', text: initialStatus });
  const body = el('div');
  const setStatus = (text, kind = 'muted') => { statusEl.textContent = text; statusEl.className = kind; };

  root.replaceChildren(
    el('div', { class: 'toolbar' }, titleEl, backLink()),
    el('nav', { class: 'stepper', 'aria-label': 'مرحله‌ها' }, STEPS.map((s) =>
      el('a', {
        href: stepHref(id, s.n), class: `dot${s.n === n ? ' current' : ''}`, 'data-testid': 'step-dot',
        'aria-label': `مرحله ${faNumber(s.n)}: ${s.title}`, 'aria-current': s.n === n ? 'step' : null, text: faNumber(s.n)
      }))),
    el('h3', { class: 'step-title', 'data-testid': 'step-heading', text: stepHeading(n) }),
    body,
    el('div', { class: 'wizard-nav' }, nav('مرحلهٔ قبلی', prev, 'prev'), statusEl, nav('مرحلهٔ بعدی', next, 'next')));

  const view = STEP_VIEWS[n];
  if (view) {
    view(body, { project, repos, setStatus, setTitle: (t) => { titleEl.textContent = t; }, onLeave: ctx.onLeave });
    if (initialFailed) setStatus(initialStatus, 'error');
  } else body.replaceChildren(placeholderBody(n));
}
