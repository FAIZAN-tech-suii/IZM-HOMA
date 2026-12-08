-- v19: shared permanent delivery notes and vehicle number on bills.
CREATE TABLE IF NOT EXISTS delivery_notes (
  employee_id INTEGER PRIMARY KEY,
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE
);
ALTER TABLE bills ADD COLUMN vehicle_no TEXT;
