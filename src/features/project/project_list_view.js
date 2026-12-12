import { el } from './dom.js';
import { confirmDialog, formDialog } from './dialogs.js';
import { toListItem, faNumber } from './project_model.js';
import { hrefs } from '../../app/router.js';

export function errorBox(message, onRetry) {
  return el('div', { class: 'card', 'data-testid': 'load-error' },
    el('p', { class: 'error', text: message }),
    el('button', { type: 'button', class: 'btn', 'data-testid': 'retry', text: 'تلاش دوباره', onclick: onRetry }));
}

export async function renderHome(root, ctx) {
  root.replaceChildren(el('p', { class: 'muted', text: 'در حال بارگذاری...' }));
  let repos; let projects;
  try { repos = await ctx.getRepos(); projects = await repos.projects.list(); }
  catch (e) { if (!ctx.isStale()) root.replaceChildren(errorBox(e.message, () => renderHome(root, ctx))); return; }
  if (ctx.isStale()) return;
  const refresh = () => renderHome(root, ctx);

  const newProject = async () => {
    const created = await formDialog({
      title: 'پروژهٔ جدید', label: 'نام پروژه', submitText: 'ساخت پروژه',
      onSubmit: (name) => repos.projects.create({ project_name: name })
    });
    if (created) ctx.navigate(hrefs.project(created.id));
  };

  const remove = async (p) => {
    const ok = await confirmDialog({
      title: 'حذف پروژه',
      message: `پروژهٔ «${p.project_name}» با همهٔ اطلاعات پمپ، موتور و معماری انرژی آن حذف می‌شود. این کار قابل بازگشت نیست.`,
      confirmText: 'حذف', danger: true
    });
    if (!ok) return;
    try { await repos.projects.remove(p.id); } catch (e) { alert(e.message); }
    refresh();
  };

  const list = projects.length === 0
    ? el('div', { class: 'card empty', 'data-testid': 'empty' },
        el('p', { text: 'هنوز پروژه‌ای ندارید.' }),
        el('p', { class: 'muted', text: 'با «پروژهٔ جدید» اولین طراحی را شروع کنید.' }))
    : el('ul', { class: 'list', 'data-testid': 'project-list' }, projects.map((p) => {
        const m = toListItem(p);
        return el('li', { class: 'item', 'data-testid': 'project-item' },
          el('div', { class: 'item-main' },
            el('strong', { class: 'item-title', text: m.title }),
            m.subtitle ? el('span', { class: 'muted', text: m.subtitle }) : null,
            el('span', { class: 'muted', text: `آخرین ویرایش: ${m.updated}` }),
            el('span', { class: 'badge', text: m.step })),
          el('div', { class: 'item-actions' },
            el('a', { class: 'btn', href: hrefs.project(m.id), 'data-testid': 'open-project', text: 'باز کردن' }),
            el('button', { type: 'button', class: 'btn secondary', 'data-testid': 'delete-project', text: 'حذف', onclick: () => remove(p) })));
      }));

  root.replaceChildren(
    el('div', { class: 'toolbar' },
      el('h2', { text: projects.length ? `پروژه‌ها (${faNumber(projects.length)})` : 'پروژه‌ها' }),
      el('button', { type: 'button', class: 'btn', 'data-testid': 'new-project', text: 'پروژهٔ جدید', onclick: newProject })),
    list);
}
