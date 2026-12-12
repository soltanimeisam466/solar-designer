import { PROJECT_RULES } from '../../domain/project/project_rules.js';
import { NotFoundError, ValidationError } from '../../core/errors/errors.js';
import { validateRow, insertSql, updateSql } from './helpers.js';

const RULES = PROJECT_RULES;

export function projectsRepo(db) {
  const row = (id) => db.get('SELECT * FROM projects WHERE id = ?', [id]);
  const must = (id) => { const r = row(id); if (!r) throw new NotFoundError('پروژه', id); return r; };

  return {
    async create(input) {
      const data = validateRow(RULES, { user_level: 'simple', ...input });
      return db.write(() => {
        const now = db.now();
        const q = insertSql('projects', { ...data, wizard_step: 1, created_at: now, updated_at: now });
        return must(db.run(q.sql, q.params).lastInsertRowid);
      });
    },
    async get(id) { return row(id); },
    async list() { return db.all('SELECT * FROM projects ORDER BY updated_at DESC, id DESC'); },
    async update(id, patch) {
      const data = validateRow(RULES, patch, { partial: true });
      return db.write(() => {
        must(id);
        const q = updateSql('projects', { ...data, updated_at: db.now() }, id);
        db.run(q.sql, q.params);
        return must(id);
      });
    },
    async setWizardStep(id, step) {
      if (!Number.isInteger(step) || step < 1 || step > 7) throw new ValidationError('wizard_step', 'مرحله باید عدد صحیح ۱ تا ۷ باشد');
      return db.write(() => {
        must(id);
        // جابه‌جایی بین مرحله‌ها «ویرایش» حساب نمی‌شود، پس updated_at عوض نمی‌شود.
        db.run('UPDATE projects SET wizard_step = ? WHERE id = ?', [step, id]);
        return must(id);
      });
    },
    async remove(id) {
      return db.write(() => {
        must(id);
        // حذف صریح فرزندان، علاوه بر ON DELETE CASCADE (کلید خارجی ممکن است بعد از export در sql.js غیرفعال شود)
        db.run('DELETE FROM motors WHERE pump_id IN (SELECT id FROM pumps WHERE project_id = ?)', [id]);
        db.run('DELETE FROM pumps WHERE project_id = ?', [id]);
        db.run('DELETE FROM energy_systems WHERE project_id = ?', [id]);
        db.run('DELETE FROM projects WHERE id = ?', [id]);
        return true;
      });
    }
  };
}
