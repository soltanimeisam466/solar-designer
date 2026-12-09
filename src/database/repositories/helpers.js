import { ValidationError } from '../../core/errors/errors.js';

/** rules: { field: (value) => cleanedValue }. در حالت partial فقط کلیدهای داده‌شده بررسی می‌شوند. */
export function validateRow(rules, input, { partial = false } = {}) {
  if (input === null || typeof input !== 'object') throw new ValidationError('_', 'ورودی نامعتبر است');
  for (const k of Object.keys(input)) {
    if (!(k in rules)) throw new ValidationError(k, 'فیلد ناشناخته است');
  }
  const out = {};
  for (const f of Object.keys(rules)) {
    if (partial && !(f in input)) continue;
    out[f] = rules[f](input[f]);
  }
  return out;
}

export function insertSql(table, row) {
  const cols = Object.keys(row);
  return { sql: `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, params: cols.map((c) => row[c]) };
}

export function updateSql(table, row, id) {
  const cols = Object.keys(row);
  return { sql: `UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, params: [...cols.map((c) => row[c]), id] };
}

/** ادغام وضعیت منبع: مقدار null یعنی حذف وضعیت آن فیلد. */
export function mergeSources(existingJson, patch, allowedFields, allowedStatuses) {
  const merged = { ...JSON.parse(existingJson || '{}') };
  for (const [k, v] of Object.entries(patch ?? {})) {
    if (!allowedFields.includes(k)) throw new ValidationError(`sources.${k}`, 'فیلد ناشناخته برای وضعیت منبع');
    if (v === null) { delete merged[k]; continue; }
    if (!allowedStatuses.includes(v)) throw new ValidationError(`sources.${k}`, `وضعیت منبع مجاز نیست (مجاز: ${allowedStatuses.join('، ')})`);
    merged[k] = v;
  }
  return merged;
}
