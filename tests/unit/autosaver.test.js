import test from 'node:test';
import assert from 'node:assert/strict';
import { createAutosaver } from '../../src/core/utilities/autosaver.js';

function fakeTimers() {
  let id = 0; const timers = new Map();
  return {
    setTimer: (fn) => { timers.set(++id, fn); return id; },
    clearTimer: (i) => timers.delete(i),
    fire() { const t = [...timers.entries()]; timers.clear(); t.forEach(([, fn]) => fn()); },
    get pending() { return timers.size; }
  };
}
const tick = () => new Promise((r) => setImmediate(r));

test('چند تغییر پشت‌سرهم فقط یک ذخیره می‌سازد', async () => {
  const tm = fakeTimers(); let saves = 0; const statuses = [];
  const a = createAutosaver({ save: async () => { saves++; }, setTimer: tm.setTimer, clearTimer: tm.clearTimer, onStatus: (s) => statuses.push(s) });
  a.touch(); a.touch(); a.touch();
  assert.equal(tm.pending, 1);
  assert.equal(saves, 0);
  tm.fire(); await tick();
  assert.equal(saves, 1);
  assert.deepEqual(statuses.filter((s) => s !== 'pending'), ['saving', 'saved']);
  assert.equal(a.isDirty, false);
});

test('flush بلافاصله ذخیره می‌کند و زمان‌سنج را لغو می‌کند؛ بدون تغییر کاری نمی‌کند', async () => {
  const tm = fakeTimers(); let saves = 0;
  const a = createAutosaver({ save: async () => { saves++; }, setTimer: tm.setTimer, clearTimer: tm.clearTimer });
  await a.flush(); assert.equal(saves, 0);
  a.touch(); await a.flush();
  assert.equal(saves, 1); assert.equal(tm.pending, 0);
});

test('تغییر حین ذخیره، ذخیرهٔ دوم می‌سازد و ذخیره‌ها هم‌پوشانی ندارند', async () => {
  const tm = fakeTimers(); let active = 0; let maxActive = 0; let saves = 0; let release;
  const a = createAutosaver({
    save: async () => { active++; maxActive = Math.max(maxActive, active); saves++; await new Promise((r) => { release = r; }); active--; },
    setTimer: tm.setTimer, clearTimer: tm.clearTimer
  });
  a.touch(); const f = a.flush(); await tick();
  a.touch(); const g = a.flush();
  release(); await tick(); release(); await Promise.all([f, g]);
  assert.equal(saves, 2); assert.equal(maxActive, 1);
});

test('خطای ذخیره گزارش می‌شود و ذخیرهٔ بعدی دوباره تلاش می‌کند', async () => {
  const tm = fakeTimers(); let fail = true; let saves = 0; const events = [];
  const a = createAutosaver({ save: async () => { saves++; if (fail) throw new Error('disk'); }, setTimer: tm.setTimer, clearTimer: tm.clearTimer, onStatus: (s, e) => events.push([s, e?.message]) });
  a.touch(); await a.flush();
  assert.deepEqual(events.at(-1), ['error', 'disk']);
  assert.equal(a.isDirty, true);
  fail = false; await a.flush();
  assert.equal(saves, 2); assert.equal(events.at(-1)[0], 'saved'); assert.equal(a.isDirty, false);
});

test('dispose زمان‌سنج را لغو می‌کند', () => {
  const tm = fakeTimers();
  const a = createAutosaver({ save: async () => {}, setTimer: tm.setTimer, clearTimer: tm.clearTimer });
  a.touch(); a.dispose(); assert.equal(tm.pending, 0);
});
