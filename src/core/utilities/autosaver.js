/**
 * ذخیرهٔ خودکار با تأخیر (debounce) و بدون هم‌پوشانی ذخیره‌ها.
 * touch(): تغییری رخ داده؛ flush(): همین حالا ذخیره کن و تا پایان صبر کن؛ dispose(): زمان‌سنج را لغو کن.
 * وضعیت‌ها به onStatus داده می‌شود: pending، saving، saved، error.
 */
export function createAutosaver({ save, delay = 600, setTimer = setTimeout, clearTimer = clearTimeout, onStatus = () => {} }) {
  let timer = null; let dirty = false; let running = null;

  async function loop() {
    while (dirty) {
      dirty = false;
      onStatus('saving');
      try { await save(); } catch (e) { dirty = true; onStatus('error', e); return; }
      if (!dirty) onStatus('saved');
    }
  }

  // نکته: loop ممکن است همگام تمام شود؛ پاک‌کردن running باید بعد از انتساب آن (در finally ناهمگام) انجام شود.
  function drain() {
    if (running) return running;
    running = loop().finally(() => { running = null; });
    return running;
  }

  return {
    touch() {
      dirty = true;
      if (timer !== null) clearTimer(timer);
      timer = setTimer(() => { timer = null; drain(); }, delay);
      onStatus('pending');
    },
    async flush() {
      if (timer !== null) { clearTimer(timer); timer = null; }
      await drain();
    },
    dispose() { if (timer !== null) { clearTimer(timer); timer = null; } },
    get isDirty() { return dirty; }
  };
}
