// بارگذاری sql.js (SQLite در مرورگر). فایل‌ها باید محلی باشند (vendor/) تا آفلاین کار کند.
let sqlPromise = null;

export function loadSqlJs() {
  if (!sqlPromise) {
    sqlPromise = (async () => {
      const head = await fetch('vendor/sql-wasm.js').catch(() => null);
      if (!head || !head.ok) {
        throw new Error('SQLite نصب نشده: فایل‌های vendor/sql-wasm.js و vendor/sql-wasm.wasm وجود ندارند. get_sqljs.ps1 را اجرا کنید.');
      }
      if (typeof initSqlJs === 'undefined') {
        await new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = 'vendor/sql-wasm.js'; s.onload = res; s.onerror = () => rej(new Error('بارگذاری sql-wasm.js ناموفق'));
          document.head.appendChild(s);
        });
      }
      return initSqlJs({ locateFile: (f) => `vendor/${f}` });
    })().catch((e) => { sqlPromise = null; throw e; });
  }
  return sqlPromise;
}

// آزمون دودی فاز صفر (پایگاه موقت در حافظه)
export async function sqliteSmokeTest() {
  let SQL;
  try { SQL = await loadSqlJs(); } catch (e) { return e.message; }
  const db = new SQL.Database();
  db.run('CREATE TABLE smoke (id INTEGER PRIMARY KEY, name TEXT NOT NULL)');
  db.run('INSERT INTO smoke (name) VALUES (?)', ['پروژه آزمایشی']);
  const r = db.exec('SELECT COUNT(*), MAX(name) FROM smoke')[0].values[0];
  db.close();
  return `SQLite موفق: ${r[0]} رکورد، نام: ${r[1]}`;
}
