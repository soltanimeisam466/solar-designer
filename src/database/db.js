import { MIGRATIONS, LATEST_VERSION } from './schema.js';

const norm = (params) => params.map((p) => (p === undefined ? null : p));

/**
 * لایهٔ نازک روی یک adapter با سه متد همگام: exec(sql)، run(sql, params)، all(sql, params).
 * adapter مرورگر sql.js است و adapter آزمون‌ها node:sqlite.
 */
export class Database {
  constructor(adapter, { now = () => new Date().toISOString(), persist = null } = {}) {
    this.adapter = adapter; this.now = now; this._persist = persist; this._inWrite = false;
  }

  async init() {
    this.adapter.exec('PRAGMA foreign_keys = ON');
    const applied = this._migrate();
    if (applied > 0 && this._persist) await this._persist();
  }

  run(sql, params = []) { return this.adapter.run(sql, norm(params)); }
  all(sql, params = []) { return this.adapter.all(sql, norm(params)); }
  get(sql, params = []) { return this.all(sql, params)[0] ?? null; }
  schemaVersion() { return this.get('SELECT MAX(version) AS v FROM schema_migrations').v ?? 0; }

  /** اجرای fn (همگام) داخل یک تراکنش؛ در خطا کاملاً برگردانده می‌شود، در موفقیت ذخیرهٔ دائمی انجام می‌شود. */
  async write(fn) {
    if (this._inWrite) throw new Error('تراکنش تودرتو پشتیبانی نمی‌شود');
    this._inWrite = true;
    let result;
    try {
      this.adapter.exec('BEGIN');
      try { result = fn(); this.adapter.exec('COMMIT'); }
      catch (e) { try { this.adapter.exec('ROLLBACK'); } catch { /* ignore */ } throw e; }
    } finally { this._inWrite = false; }
    if (this._persist) await this._persist();
    return result;
  }

  _migrate() {
    this.adapter.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)');
    const applied = new Set(this.all('SELECT version FROM schema_migrations').map((r) => r.version));
    const maxApplied = Math.max(0, ...applied);
    if (maxApplied > LATEST_VERSION) {
      throw new Error(`پایگاه داده با نسخهٔ جدیدتر برنامه (ساختار ${maxApplied}) ساخته شده است. برنامه را به‌روزرسانی کنید.`);
    }
    let count = 0;
    for (const m of MIGRATIONS) {
      if (applied.has(m.version)) continue;
      this.adapter.exec('BEGIN');
      try {
        this.adapter.exec(m.sql);
        this.run('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)', [m.version, m.name, this.now()]);
        this.adapter.exec('COMMIT');
        count++;
      } catch (e) { try { this.adapter.exec('ROLLBACK'); } catch { /* ignore */ } throw e; }
    }
    return count;
  }
}
