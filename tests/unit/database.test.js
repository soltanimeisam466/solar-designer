import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeDb } from '../helpers/node-adapter.js';
import { ValidationError, NotFoundError } from '../../src/core/errors/errors.js';
import { LATEST_VERSION } from '../../src/database/schema.js';

const rejects = (p, cls, field) => assert.rejects(p, (e) => e instanceof cls && (!field || e.field === field));

test('مهاجرت: جدول‌ها ساخته می‌شوند و اجرای دوباره تکرار نمی‌شود', async () => {
  const { db } = await makeDb();
  const names = db.all("SELECT name FROM sqlite_master WHERE type='table'").map((r) => r.name);
  for (const t of ['projects', 'pumps', 'motors', 'energy_systems', 'schema_migrations']) assert.ok(names.includes(t), t);
  assert.equal(db.schemaVersion(), LATEST_VERSION);
  await db.init();
  assert.equal(db.all('SELECT * FROM schema_migrations').length, 1);
});

test('مهاجرت: پایگاه با نسخهٔ جدیدتر از برنامه رد می‌شود', async () => {
  const { db } = await makeDb();
  db.run("INSERT INTO schema_migrations (version, name, applied_at) VALUES (99, 'future', 'x')");
  await assert.rejects(db.init(), /نسخهٔ جدیدتر/);
});

test('پروژه: ذخیره و بازیابی بدون گرد کردن عددها', async () => {
  const { repos } = await makeDb();
  const p = await repos.projects.create({ project_name: '  چاه شمالی ', customer: 'آقای الف', latitude: 36.123456789, longitude: 49.987654321, altitude: 1250.5 });
  const g = await repos.projects.get(p.id);
  assert.equal(g.project_name, 'چاه شمالی');
  assert.equal(g.latitude, 36.123456789);
  assert.equal(g.longitude, 49.987654321);
  assert.equal(g.altitude, 1250.5);
  assert.equal(g.user_level, 'simple');
  assert.equal(g.wizard_step, 1);
});

test('پروژه: فیلد ناقص با مقدار فرضی پر نمی‌شود', async () => {
  const { repos } = await makeDb();
  const p = await repos.projects.create({ project_name: 'الف' });
  assert.equal(p.customer, null);
  assert.equal(p.latitude, null);
  assert.equal(p.altitude, null);
  const pump = await repos.pumps.create(p.id, { pump_type: 'submersible' });
  assert.equal(pump.flow_rate, null);
  assert.equal(pump.operating_hours, null);
  const motor = await repos.motors.create(pump.id, {});
  assert.equal(motor.output_power, null);
  assert.equal(motor.efficiency, null);
  assert.equal(motor.phase, null);
});

test('پروژه: ورودی نامعتبر رد می‌شود', async () => {
  const { repos } = await makeDb();
  await rejects(repos.projects.create({ project_name: '   ' }), ValidationError, 'project_name');
  await rejects(repos.projects.create({}), ValidationError, 'project_name');
  await rejects(repos.projects.create({ project_name: 'x', user_level: 'expert' }), ValidationError, 'user_level');
  await rejects(repos.projects.create({ project_name: 'x', latitude: 120 }), ValidationError, 'latitude');
  await rejects(repos.projects.create({ project_name: 'x', longitude: '49' }), ValidationError, 'longitude');
  await rejects(repos.projects.create({ project_name: 'x', foo: 1 }), ValidationError, 'foo');
});

test('پروژه: فهرست بر اساس آخرین ویرایش و به‌روزرسانی updated_at', async () => {
  const { repos } = await makeDb();
  const a = await repos.projects.create({ project_name: 'A' });
  const b = await repos.projects.create({ project_name: 'B' });
  assert.deepEqual((await repos.projects.list()).map((p) => p.project_name), ['B', 'A']);
  const a2 = await repos.projects.update(a.id, { customer: 'مشتری' });
  assert.equal(a2.customer, 'مشتری');
  assert.equal(a2.created_at, a.created_at);
  assert.notEqual(a2.updated_at, a.updated_at);
  assert.deepEqual((await repos.projects.list()).map((p) => p.project_name), ['A', 'B']);
  await rejects(repos.projects.update(a.id, { project_name: '' }), ValidationError, 'project_name');
  await rejects(repos.projects.update(a.id, { wizard_step: 3 }), ValidationError, 'wizard_step');
  await rejects(repos.projects.update(9999, { customer: 'x' }), NotFoundError);
  assert.ok(b);
});

test('پروژه: مرحلهٔ ویزارد فقط ۱ تا ۷', async () => {
  const { repos } = await makeDb();
  const p = await repos.projects.create({ project_name: 'A' });
  assert.equal((await repos.projects.setWizardStep(p.id, 5)).wizard_step, 5);
  await rejects(repos.projects.setWizardStep(p.id, 0), ValidationError, 'wizard_step');
  await rejects(repos.projects.setWizardStep(p.id, 8), ValidationError, 'wizard_step');
  await rejects(repos.projects.setWizardStep(p.id, 2.5), ValidationError, 'wizard_step');
});

test('پروژه: جابه‌جایی مرحلهٔ ویزارد «آخرین ویرایش» را تغییر نمی‌دهد', async () => {
  const { repos } = await makeDb();
  const p = await repos.projects.create({ project_name: 'A' });
  const q = await repos.projects.setWizardStep(p.id, 4);
  assert.equal(q.wizard_step, 4);
  assert.equal(q.updated_at, p.updated_at);
});

test('پمپ و موتور: ذخیره، وضعیت منبع و ادغام آن', async () => {
  const { repos } = await makeDb();
  const p = await repos.projects.create({ project_name: 'A' });
  const pump = await repos.pumps.create(p.id, { pump_type: 'submersible', flow_rate: 12.5, working_head: 60, operating_hours: 6, sources: { flow_rate: 'datasheet', operating_hours: 'manual' } });
  assert.deepEqual(pump.sources, { flow_rate: 'datasheet', operating_hours: 'manual' });
  const motor = await repos.motors.create(pump.id, {
    output_power: 2.2, power_unit: 'kW', voltage: 380, phase: 3, current: 5.1, frequency: 50, power_factor: 0.82, efficiency: 0.88,
    connection_type: 'star', extra: { service_factor: 1.15 }, sources: { output_power: 'nameplate', efficiency: 'estimated' }
  });
  assert.equal(motor.efficiency, 0.88);
  assert.deepEqual(motor.extra, { service_factor: 1.15 });
  const m2 = await repos.motors.update(motor.id, { efficiency: 0.9, extra: { motor_type: 'induction' }, sources: { efficiency: 'datasheet', output_power: null } });
  assert.deepEqual(m2.sources, { efficiency: 'datasheet' });
  assert.deepEqual(m2.extra, { service_factor: 1.15, motor_type: 'induction' });
  assert.equal((await repos.pumps.listByProject(p.id)).length, 1);
  assert.equal((await repos.motors.listByPump(pump.id)).length, 1);
});

test('پمپ و موتور: مقدارهای نامعتبر رد می‌شوند', async () => {
  const { repos } = await makeDb();
  const p = await repos.projects.create({ project_name: 'A' });
  const pump = await repos.pumps.create(p.id, {});
  await rejects(repos.pumps.create(p.id, { operating_hours: 30 }), ValidationError, 'operating_hours');
  await rejects(repos.pumps.create(p.id, { flow_rate: 0 }), ValidationError, 'flow_rate');
  await rejects(repos.pumps.create(p.id, { pump_type: 'rocket' }), ValidationError, 'pump_type');
  await rejects(repos.pumps.create(p.id, { sources: { flow_rate: 'guess' } }), ValidationError, 'sources.flow_rate');
  await rejects(repos.pumps.create(p.id, { sources: { color: 'manual' } }), ValidationError, 'sources.color');
  await rejects(repos.motors.create(pump.id, { efficiency: 88 }), ValidationError, 'efficiency');   // درصد نه نسبت
  await rejects(repos.motors.create(pump.id, { power_factor: 0 }), ValidationError, 'power_factor');
  await rejects(repos.motors.create(pump.id, { phase: 2 }), ValidationError, 'phase');
  await rejects(repos.motors.create(pump.id, { power_unit: 'W' }), ValidationError, 'power_unit');
  await rejects(repos.motors.create(pump.id, { extra: [1] }), ValidationError, 'extra');
  await rejects(repos.pumps.create(9999, {}), NotFoundError);
  await rejects(repos.motors.create(9999, {}), NotFoundError);
});

test('معماری انرژی: چهار نوع مجاز و یک رکورد برای هر پروژه', async () => {
  const { repos, db } = await makeDb();
  const p = await repos.projects.create({ project_name: 'A' });
  assert.equal(await repos.energySystems.getByProject(p.id), null);
  const e1 = await repos.energySystems.setForProject(p.id, { architecture_type: 'solar' });
  assert.equal(e1.architecture_type, 'solar');
  const e2 = await repos.energySystems.setForProject(p.id, { architecture_type: 'battery', design_parameters: { dod: 0.8 } });
  assert.equal(e2.id, e1.id);
  assert.deepEqual(e2.design_parameters, { dod: 0.8 });
  assert.equal(db.all('SELECT * FROM energy_systems').length, 1);
  for (const t of ['solar', 'hybrid', 'existing_inverter', 'battery']) await repos.energySystems.setForProject(p.id, { architecture_type: t });
  await rejects(repos.energySystems.setForProject(p.id, { architecture_type: 'wind' }), ValidationError, 'architecture_type');
  await rejects(repos.energySystems.setForProject(p.id, {}), ValidationError, 'architecture_type');
  await rejects(repos.energySystems.setForProject(9999, { architecture_type: 'solar' }), NotFoundError);
});

test('حذف پروژه همهٔ فرزندان را حذف می‌کند و بقیه پروژه‌ها سالم می‌مانند', async () => {
  const { repos, db } = await makeDb();
  const a = await repos.projects.create({ project_name: 'A' });
  const b = await repos.projects.create({ project_name: 'B' });
  for (const p of [a, b]) {
    const pump = await repos.pumps.create(p.id, { flow_rate: 5 });
    await repos.motors.create(pump.id, { output_power: 1.1 });
    await repos.energySystems.setForProject(p.id, { architecture_type: 'solar' });
  }
  await repos.projects.remove(a.id);
  for (const t of ['projects', 'pumps', 'motors', 'energy_systems']) assert.equal(db.all(`SELECT * FROM ${t}`).length, 1, t);
  assert.equal(await repos.projects.get(a.id), null);
  await rejects(repos.projects.remove(a.id), NotFoundError);
});

test('تراکنش: خطا وسط نوشتن هیچ اثری باقی نمی‌گذارد و ذخیرهٔ دائمی صدا زده نمی‌شود', async () => {
  let persisted = 0;
  const { db, repos } = await makeDb({ persist: async () => { persisted++; } });
  const before = persisted;
  await assert.rejects(db.write(() => {
    db.run("INSERT INTO projects (project_name, created_at, updated_at) VALUES ('X', 't', 't')");
    throw new Error('boom');
  }), /boom/);
  assert.equal(db.all('SELECT * FROM projects').length, 0);
  assert.equal(persisted, before);
  await repos.projects.create({ project_name: 'ok' });
  assert.equal(persisted, before + 1);
  await assert.rejects(db.write(() => db.write(() => 1)), /تودرتو/);
});

test('ذخیره و بازیابی: داده‌ها بعد از بستن و باز کردن دوبارهٔ فایل می‌مانند', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sd-'));
  const path = join(dir, 'test.sqlite');
  try {
    const first = await makeDb({ path });
    const p = await first.repos.projects.create({ project_name: 'ماندگار', latitude: 35.7 });
    const pump = await first.repos.pumps.create(p.id, { flow_rate: 8.25, sources: { flow_rate: 'nameplate' } });
    await first.repos.motors.create(pump.id, { output_power: 3, efficiency: 0.87 });
    await first.repos.energySystems.setForProject(p.id, { architecture_type: 'hybrid' });
    first.adapter.close();

    const second = await makeDb({ path });
    assert.equal(second.db.all('SELECT * FROM schema_migrations').length, 1);
    const list = await second.repos.projects.list();
    assert.equal(list.length, 1);
    assert.equal(list[0].project_name, 'ماندگار');
    assert.equal(list[0].latitude, 35.7);
    const pumps = await second.repos.pumps.listByProject(list[0].id);
    assert.equal(pumps[0].flow_rate, 8.25);
    assert.deepEqual(pumps[0].sources, { flow_rate: 'nameplate' });
    const motors = await second.repos.motors.listByPump(pumps[0].id);
    assert.equal(motors[0].efficiency, 0.87);
    assert.equal((await second.repos.energySystems.getByProject(list[0].id)).architecture_type, 'hybrid');
    second.adapter.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('قید کلید خارجی در پایگاه فعال است', async () => {
  const { db } = await makeDb();
  assert.throws(() => db.run('INSERT INTO pumps (project_id) VALUES (12345)'), /FOREIGN KEY/i);
});
