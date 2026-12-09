// آزمون دود ذخیره‌سازی محلی. ساختار واقعی داده در فاز یک تعریف می‌شود.
export function idbSmokeTest() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('solar_designer_phase0', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('smoke', { keyPath: 'id', autoIncrement: true });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('smoke', 'readwrite');
      tx.objectStore('smoke').add({ name: 'پروژه آزمایشی', at: new Date().toISOString() });
      tx.oncomplete = () => {
        const r = db.transaction('smoke').objectStore('smoke').getAll();
        r.onsuccess = () => {
          const rows = r.result;
          db.close();
          resolve(`موفق: ${rows.length} رکورد، آخرین نام: ${rows[rows.length - 1].name}`);
        };
        r.onerror = () => reject(r.error);
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}
