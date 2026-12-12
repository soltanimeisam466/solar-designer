import { el } from './dom.js';
import { errorBox } from './project_list_view.js';
import { stepLabel } from './project_model.js';
import { hrefs } from '../../app/router.js';

const back = () => el('a', { class: 'btn secondary', href: hrefs.home, 'data-testid': 'back', text: 'بازگشت به فهرست' });

/** فعلاً فقط جای ویزارد است؛ فرم مرحله‌ها در گام‌های ۱-پ تا ۱-ج ساخته می‌شود. */
export async function renderProject(root, ctx, id) {
  root.replaceChildren(el('p', { class: 'muted', text: 'در حال بارگذاری...' }));
  let project;
  try { project = await (await ctx.getRepos()).projects.get(id); }
  catch (e) { if (!ctx.isStale()) root.replaceChildren(errorBox(e.message, () => renderProject(root, ctx, id))); return; }
  if (ctx.isStale()) return;
  if (!project) {
    root.replaceChildren(el('div', { class: 'card', 'data-testid': 'not-found' }, el('p', { text: 'این پروژه پیدا نشد (ممکن است حذف شده باشد).' }), back()));
    return;
  }
  root.replaceChildren(
    el('div', { class: 'card' },
      el('h2', { 'data-testid': 'project-title', text: project.project_name }),
      project.customer ? el('p', { class: 'muted', text: `کارفرما: ${project.customer}` }) : null,
      el('p', { class: 'badge', text: stepLabel(project.wizard_step) }),
      el('p', { class: 'warn', text: 'وضعیت: ویزارد هفت‌مرحله‌ای هنوز پیاده‌سازی نشده است (گام ۱-پ). پروژه ساخته و ذخیره شده است.' })),
    back());
}
