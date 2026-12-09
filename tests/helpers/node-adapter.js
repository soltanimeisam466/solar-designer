// adapter آزمون‌ها روی node:sqlite (فقط برای تست در Node؛ در مرورگر استفاده نمی‌شود).
import { DatabaseSync } from 'node:sqlite';
import { Database } from '../../src/database/db.js';
import { createRepositories } from '../../src/database/repositories/index.js';

export function createNodeAdapter(path = ':memory:') {
  const db = new DatabaseSync(path);
  return {
    exec: (s) => db.exec(s),
    run: (sql, p = []) => { const r = db.prepare(sql).run(...p); return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) }; },
    all: (sql, p = []) => db.prepare(sql).all(...p).map((r) => ({ ...r })),
    close: () => db.close()
  };
}

export function fakeClock() {
  let t = 0;
  return () => new Date(Date.UTC(2026, 0, 1, 0, 0, t++)).toISOString();
}

export async function makeDb({ path, persist } = {}) {
  const adapter = createNodeAdapter(path);
  const db = new Database(adapter, { now: fakeClock(), persist });
  await db.init();
  return { db, adapter, repos: createRepositories(db) };
}
