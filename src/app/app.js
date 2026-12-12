import { startRouter, hrefs } from './router.js';
import { el } from '../features/project/dom.js';
import { renderHome } from '../features/project/project_list_view.js';
import { renderWizard, renderWizardEntry } from '../features/wizard/wizard_view.js';
import { renderDiagnostics } from '../features/diagnostics/diagnostics_view.js';

export function startApp({ root, getRepos, getDb }) {
  let token = 0;
  startRouter((route) => {
    const t = ++token;
    const ctx = { getRepos, getDb, navigate: (h) => { location.hash = h; }, replace: (h) => location.replace(h), isStale: () => t !== token };
    window.scrollTo(0, 0);
    switch (route.name) {
      case 'home': return renderHome(root, ctx);
      case 'project': return renderWizardEntry(root, ctx, route.id);
      case 'wizard': return renderWizard(root, ctx, route.id, route.step);
      case 'diagnostics': return renderDiagnostics(root, ctx);
      default:
        root.replaceChildren(el('div', { class: 'card', 'data-testid': 'not-found' },
          el('p', { text: 'صفحه پیدا نشد.' }),
          el('a', { class: 'btn', href: hrefs.home, text: 'بازگشت به صفحهٔ اصلی' })));
    }
  });
}
