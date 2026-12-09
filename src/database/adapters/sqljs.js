// adapter مرورگر روی sql.js (WebAssembly)، با همان سه متد همگام که Database انتظار دارد.
export function createSqlJsAdapter(SQL, bytes) {
  const db = bytes ? new SQL.Database(bytes) : new SQL.Database();
  return {
    exec(sql) { db.exec(sql); },
    run(sql, params = []) {
      const st = db.prepare(sql);
      try { st.run(params); } finally { st.free(); }
      const changes = db.getRowsModified();
      const lastInsertRowid = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
      return { changes, lastInsertRowid };
    },
    all(sql, params = []) {
      const st = db.prepare(sql);
      try {
        st.bind(params);
        const rows = [];
        while (st.step()) rows.push(st.getAsObject());
        return rows;
      } finally { st.free(); }
    },
    export() { return db.export(); },
    close() { db.close(); }
  };
}
