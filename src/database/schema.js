// مهاجرت‌های ساختار پایگاه داده. هر تغییر بعدی یک نسخهٔ جدید اضافه می‌کند؛ نسخه‌های قبلی هرگز ویرایش نمی‌شوند.
// واحدهای داخلی: توان kW، دبی m3/h، هد m، فاصله m، ساعت h/day، راندمان و ضریب توان به‌صورت نسبت (0 تا 1).
export const MIGRATIONS = [
  {
    version: 1,
    name: 'initial_projects_pumps_motors_energy',
    sql: `
CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_name TEXT NOT NULL CHECK (length(trim(project_name)) > 0),
  customer TEXT,
  location TEXT,
  latitude REAL CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude REAL CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  altitude REAL,
  usage_type TEXT,
  user_level TEXT NOT NULL DEFAULT 'simple' CHECK (user_level IN ('simple','engineering')),
  wizard_step INTEGER NOT NULL DEFAULT 1 CHECK (wizard_step BETWEEN 1 AND 7),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE pumps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  pump_type TEXT CHECK (pump_type IS NULL OR pump_type IN ('submersible','surface','other')),
  flow_rate REAL,
  working_head REAL,
  operating_hours REAL,
  converter_to_motor_distance REAL,
  current_starting_method TEXT,
  performance_curve_reference TEXT,
  sources_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX idx_pumps_project ON pumps(project_id);
CREATE TABLE motors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pump_id INTEGER NOT NULL REFERENCES pumps(id) ON DELETE CASCADE,
  output_power REAL,
  power_unit TEXT NOT NULL DEFAULT 'kW' CHECK (power_unit IN ('kW','HP')),
  voltage REAL,
  phase INTEGER CHECK (phase IS NULL OR phase IN (1,3)),
  current REAL,
  frequency REAL,
  power_factor REAL,
  efficiency REAL,
  connection_type TEXT CHECK (connection_type IS NULL OR connection_type IN ('star','delta')),
  starting_current REAL,
  manufacturer TEXT,
  model TEXT,
  extra_json TEXT NOT NULL DEFAULT '{}',
  sources_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX idx_motors_pump ON motors(pump_id);
CREATE TABLE energy_systems (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  architecture_type TEXT NOT NULL CHECK (architecture_type IN ('solar','hybrid','existing_inverter','battery')),
  grid_mode TEXT,
  battery_mode TEXT,
  design_parameters TEXT NOT NULL DEFAULT '{}'
);
`
  }
];
export const LATEST_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;
