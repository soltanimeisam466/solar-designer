export const TOTAL_STEPS = 7;

const nf = new Intl.NumberFormat('fa-IR');
export const faNumber = (n) => nf.format(n);

export function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
  } catch { return d.toISOString(); }
}

export function stepLabel(step) { return `مرحله ${faNumber(step)} از ${faNumber(TOTAL_STEPS)}`; }

/** مدل نمایشی یک ردیف فهرست پروژه‌ها (بدون هیچ محاسبهٔ مهندسی). */
export function toListItem(p) {
  return {
    id: p.id,
    title: p.project_name,
    subtitle: [p.customer, p.location].filter(Boolean).join(' - '),
    updated: formatDate(p.updated_at),
    step: stepLabel(p.wizard_step)
  };
}
