import { text, number, oneOf, plainObject } from '../../core/validation/checks.js';
import { POWER_UNITS, PHASES, CONNECTION_TYPES, SOURCE_STATUSES } from '../../core/constants/enums.js';
import { NotFoundError, ValidationError } from '../../core/errors/errors.js';
import { validateRow, insertSql, updateSql, mergeSources } from './helpers.js';

// output_power همیشه بر حسب kW ذخیره می‌شود؛ power_unit فقط واحد نمایشی انتخاب‌شدهٔ کاربر است.
// efficiency و power_factor به‌صورت نسبت (مثلاً 0.88) ذخیره می‌شوند، نه درصد.
const RULES = {
  output_power: (v) => number('output_power', v, { min: 0, minExclusive: true }),
  power_unit: (v) => oneOf('power_unit', v ?? 'kW', POWER_UNITS, { required: true }),
  voltage: (v) => number('voltage', v, { min: 0, minExclusive: true, max: 1500 }),
  phase: (v) => oneOf('phase', v, PHASES),
  current: (v) => number('current', v, { min: 0, minExclusive: true }),
  frequency: (v) => number('frequency', v, { min: 0, minExclusive: true, max: 400 }),
  power_factor: (v) => number('power_factor', v, { min: 0, minExclusive: true, max: 1 }),
  efficiency: (v) => number('efficiency', v, { min: 0, minExclusive: true, max: 1 }),
  connection_type: (v) => oneOf('connection_type', v, CONNECTION_TYPES),
  starting_current: (v) => number('starting_current', v, { min: 0, minExclusive: true }),
  manufacturer: (v) => text('manufacturer', v, { max: 100 }),
  model: (v) => text('model', v, { max: 100 })
};
const FIELDS = [...Object.keys(RULES), 'extra'];

const toObj = (r) => (r ? { ...r, extra: JSON.parse(r.extra_json), sources: JSON.parse(r.sources_json), extra_json: undefined, sources_json: undefined } : null);

export function motorsRepo(db) {
  const row = (id) => db.get('SELECT * FROM motors WHERE id = ?', [id]);
  const must = (id) => { const r = row(id); if (!r) throw new NotFoundError('موتور', id); return r; };

  return {
    async create(pumpId, input = {}) {
      const { sources, extra, ...fields } = input;
      const data = validateRow(RULES, fields);
      const extraObj = plainObject('extra', extra);
      return db.write(() => {
        if (!db.get('SELECT id FROM pumps WHERE id = ?', [pumpId])) throw new NotFoundError('پمپ', pumpId);
        const src = mergeSources('{}', sources, FIELDS, SOURCE_STATUSES);
        const q = insertSql('motors', { pump_id: pumpId, ...data, extra_json: JSON.stringify(extraObj), sources_json: JSON.stringify(src) });
        return toObj(must(db.run(q.sql, q.params).lastInsertRowid));
      });
    },
    async get(id) { return toObj(row(id)); },
    async listByPump(pumpId) { return db.all('SELECT * FROM motors WHERE pump_id = ? ORDER BY id', [pumpId]).map(toObj); },
    async update(id, patch) {
      const { sources, extra, ...fields } = patch;
      const data = validateRow(RULES, fields, { partial: true });
      if ('power_unit' in fields && fields.power_unit === null) throw new ValidationError('power_unit', 'این فیلد الزامی است');
      return db.write(() => {
        const cur = must(id);
        const r2 = { ...data };
        if (extra !== undefined) r2.extra_json = JSON.stringify({ ...JSON.parse(cur.extra_json), ...plainObject('extra', extra) });
        if (sources !== undefined) r2.sources_json = JSON.stringify(mergeSources(cur.sources_json, sources, FIELDS, SOURCE_STATUSES));
        if (Object.keys(r2).length) { const q = updateSql('motors', r2, id); db.run(q.sql, q.params); }
        return toObj(must(id));
      });
    },
    async remove(id) { return db.write(() => { must(id); db.run('DELETE FROM motors WHERE id = ?', [id]); return true; }); }
  };
}
