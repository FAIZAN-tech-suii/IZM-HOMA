-- IZM HOMA v21: bill landmark, delivery employee vehicle no., and 24-hour temporary delivery pencil notes
ALTER TABLE bills ADD COLUMN landmark TEXT;
ALTER TABLE employees ADD COLUMN vehicle_no TEXT;

CREATE TABLE IF NOT EXISTS delivery_temp_notes (
  employee_id INTEGER PRIMARY KEY,
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_delivery_temp_notes_expires ON delivery_temp_notes(expires_at);
