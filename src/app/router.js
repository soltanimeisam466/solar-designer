export const hrefs = {
  home: '#/',
  project: (id) => `#/project/${id}`,
  step: (id, n) => `#/project/${id}/step/${n}`,
  diagnostics: '#/diagnostics'
};

export function parseRoute(hash) {
  const h = (hash || '').replace(/^#\/?/, '').replace(/\/+$/, '');
  if (h === '') return { name: 'home' };
  if (h === 'diagnostics') return { name: 'diagnostics' };
  let m = h.match(/^project\/(\d+)$/);
  if (m) return { name: 'project', id: Number(m[1]) };
  m = h.match(/^project\/(\d+)\/step\/([1-7])$/);
  if (m) return { name: 'wizard', id: Number(m[1]), step: Number(m[2]) };
  return { name: 'notfound' };
}

export function startRouter(onRoute) {
  const run = () => onRoute(parseRoute(location.hash));
  window.addEventListener('hashchange', run);
  run();
}
