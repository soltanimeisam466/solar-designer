import { text, number, oneOf } from '../../core/validation/checks.js';
import { PUMP_TYPES, SOURCE_STATUSES } from '../../core/constants/enums.js';
import { NotFoundError } from '../../core/errors/errors.js';
import { validateRow, insertSql, updateSql, mergeSources } from './helpers.js';

const RULES = {
  pump_type: (v) => oneOf('pump_type', v, PUMP_TYPES),
  flow_rate: (v) => number('flow_rate', v, { min: 0, minExclusive: true }),               // m3/h
  working_head: (v) => number('working_head', v, { min: 0, minExclusive: true }),         // m
  operating_hours: (v) => number('operating_hours', v, { min: 0, minExclusive: true, max: 24 }), // h/day
  converter_to_motor_distance: (v) => number('converter_to_motor_distance', v, { min: 0 }),     // m
  current_starting_method: (v) => text('current_starting_method', v, { max: 100 }),
  performance_curve_reference: (v) => text('performance_curve_reference', v, { max: 300 })
};
const FIELDS = Object.keys(RULES);

const toObj = (r) => (r ? { ...r, sources: JSON.parse(r.sources_json), sources_json: undefined } : null);

export function pumpsRepo(db) {
  const row = (id) => db.get('SELECT * FROM pumps WHERE id = ?', [id]);
  const must = (id) => { const r = row(id); if (!r) throw new NotFoundError('پمپ', id); return r; };

  return {
    async create(projectId, input = {}) {
      const { sources, ...fields } = input;
      const data = validateRow(RULES, fields);
      return db.write(() => {
        if (!db.get('SELECT id FROM projects WHERE id = ?', [projectId])) throw new NotFoundError('پروژه', projectId);
        const src = mergeSources('{}', sources, FIELDS, SOURCE_STATUSES);
        const q = insertSql('pumps', { project_id: projectId, ...data, sources_json: JSON.stringify(src) });
        return toObj(must(db.run(q.sql, q.params).lastInsertRowid));
      });
    },
    async get(id) { return toObj(row(id)); },
    async listByProject(projectId) { return db.all('SELECT * FROM pumps WHERE project_id = ? ORDER BY id', [projectId]).map(toObj); },
    async update(id, patch) {
      const { sources, ...fields } = patch;
      const data = validateRow(RULES, fields, { partial: true });
      return db.write(() => {
        const cur = must(id);
        const row2 = { ...data };
        if (sources !== undefined) row2.sources_json = JSON.stringify(mergeSources(cur.sources_json, sources, FIELDS, SOURCE_STATUSES));
        if (Object.keys(row2).length) { const q = updateSql('pumps', row2, id); db.run(q.sql, q.params); }
        return toObj(must(id));
      });
    },
    async remove(id) {
      return db.write(() => { must(id); db.run('DELETE FROM motors WHERE pump_id = ?', [id]); db.run('DELETE FROM pumps WHERE id = ?', [id]); return true; });
    }
  };
}
