import { text, oneOf, plainObject } from '../../core/validation/checks.js';
import { ARCHITECTURES } from '../../core/constants/enums.js';
import { NotFoundError } from '../../core/errors/errors.js';

const toObj = (r) => (r ? { ...r, design_parameters: JSON.parse(r.design_parameters) } : null);

export function energySystemsRepo(db) {
  return {
    async getByProject(projectId) { return toObj(db.get('SELECT * FROM energy_systems WHERE project_id = ?', [projectId])); },
    /** برای هر پروژه یک معماری انرژی نگه‌داری می‌شود؛ فراخوانی دوباره آن را جایگزین می‌کند. */
    async setForProject(projectId, input) {
      const architecture = oneOf('architecture_type', input?.architecture_type, ARCHITECTURES, { required: true });
      const grid = text('grid_mode', input.grid_mode, { max: 100 });
      const battery = text('battery_mode', input.battery_mode, { max: 100 });
      const params = JSON.stringify(plainObject('design_parameters', input.design_parameters));
      return db.write(() => {
        if (!db.get('SELECT id FROM projects WHERE id = ?', [projectId])) throw new NotFoundError('پروژه', projectId);
        const ex = db.get('SELECT id FROM energy_systems WHERE project_id = ?', [projectId]);
        if (ex) db.run('UPDATE energy_systems SET architecture_type = ?, grid_mode = ?, battery_mode = ?, design_parameters = ? WHERE id = ?', [architecture, grid, battery, params, ex.id]);
        else db.run('INSERT INTO energy_systems (project_id, architecture_type, grid_mode, battery_mode, design_parameters) VALUES (?, ?, ?, ?, ?)', [projectId, architecture, grid, battery, params]);
        db.run('UPDATE projects SET updated_at = ? WHERE id = ?', [db.now(), projectId]);
        return toObj(db.get('SELECT * FROM energy_systems WHERE project_id = ?', [projectId]));
      });
    }
  };
}
