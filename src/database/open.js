import { loadSqlJs } from './sqlite.js';
import { createSqlJsAdapter } from './adapters/sqljs.js';
import { loadBytes, saveBytes } from './storage.js';
import { Database } from './db.js';
import { createRepositories } from './repositories/index.js';

/** باز کردن پایگاه دائمی برنامه: بارگذاری از IndexedDB، مهاجرت ساختار، و ذخیرهٔ خودکار بعد از هر نوشتن. */
export async function openAppDatabase() {
  const SQL = await loadSqlJs();
  const bytes = await loadBytes();
  const adapter = createSqlJsAdapter(SQL, bytes);
  const db = new Database(adapter, {
    persist: async () => {
      await saveBytes(adapter.export());
      adapter.exec('PRAGMA foreign_keys = ON'); // export() در sql.js این تنظیم را بازنشانی می‌کند
    }
  });
  await db.init();
  return { db, repos: createRepositories(db) };
}
