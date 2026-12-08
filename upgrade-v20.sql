-- IZM HOMA v20: store ID No. and factory dispatch tracking
ALTER TABLE stores ADD COLUMN code_no TEXT;

CREATE TABLE IF NOT EXISTS factory_dispatches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dispatch_no TEXT UNIQUE,
  dispatch_date TEXT NOT NULL,
  employee_id INTEGER,
  taken_by TEXT NOT NULL,
  vehicle_no TEXT,
  destination TEXT,
  notes TEXT,
  total_qty REAL NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(employee_id) REFERENCES employees(id)
);

CREATE TABLE IF NOT EXISTS factory_dispatch_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dispatch_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  item_name TEXT NOT NULL,
  unit TEXT,
  quantity REAL NOT NULL DEFAULT 0,
  slot_no TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(dispatch_id) REFERENCES factory_dispatches(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_factory_dispatches_date ON factory_dispatches(dispatch_date);
CREATE INDEX IF NOT EXISTS idx_factory_dispatch_items_dispatch ON factory_dispatch_items(dispatch_id);
