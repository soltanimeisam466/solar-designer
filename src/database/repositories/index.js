import { projectsRepo } from './projects.js';
import { pumpsRepo } from './pumps.js';
import { motorsRepo } from './motors.js';
import { energySystemsRepo } from './energy_systems.js';

export function createRepositories(db) {
  return { projects: projectsRepo(db), pumps: pumpsRepo(db), motors: motorsRepo(db), energySystems: energySystemsRepo(db) };
}
