export const hrefs = {
  home: '#/',
  project: (id) => `#/project/${id}`,
  diagnostics: '#/diagnostics'
};

export function parseRoute(hash) {
  const h = (hash || '').replace(/^#\/?/, '').replace(/\/+$/, '');
  if (h === '') return { name: 'home' };
  if (h === 'diagnostics') return { name: 'diagnostics' };
  const m = h.match(/^project\/(\d+)$/);
  if (m) return { name: 'project', id: Number(m[1]) };
  return { name: 'notfound' };
}

export function startRouter(onRoute) {
  const run = () => onRoute(parseRoute(location.hash));
  window.addEventListener('hashchange', run);
  run();
}
