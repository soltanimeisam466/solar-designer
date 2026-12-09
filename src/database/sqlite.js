// SQLite در مرورگر با sql.js (WebAssembly). فایل‌ها باید محلی باشند (vendor/) تا آفلاین کار کند.
// اگر فایل‌ها نصب نشده باشند، آزمون صریحاً «نصب نشده» گزارش می‌دهد.
export async function sqliteSmokeTest() {
  const head = await fetch('vendor/sql-wasm.js').catch(() => null);
  if (!head || !head.ok) {
    return 'SQLite نصب نشده: فایل‌های vendor/sql-wasm.js و vendor/sql-wasm.wasm وجود ندارند. get_sqljs.ps1 را اجرا کنید.';
  }
  await new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'vendor/sql-wasm.js'; s.onload = res; s.onerror = () => rej(new Error('بارگذاری sql-wasm.js ناموفق'));
    document.head.appendChild(s);
  });
  const SQL = await initSqlJs({ locateFile: (f) => `vendor/${f}` });
  const db = new SQL.Database();
  db.run('CREATE TABLE smoke (id INTEGER PRIMARY KEY, name TEXT NOT NULL)');
  db.run('INSERT INTO smoke (name) VALUES (?)', ['پروژه آزمایشی']);
  const r = db.exec('SELECT COUNT(*), MAX(name) FROM smoke')[0].values[0];
  db.close();
  return `SQLite موفق: ${r[0]} رکورد، نام: ${r[1]}`;
}
