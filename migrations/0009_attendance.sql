CREATE TABLE IF NOT EXISTS attendance_visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL,
  check_in_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  check_in_latitude REAL NOT NULL,
  check_in_longitude REAL NOT NULL,
  device_id TEXT NOT NULL,
  check_out_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(employee_id) REFERENCES employees(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_one_open_visit
  ON attendance_visits(employee_id) WHERE check_out_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_attendance_visits_employee_time
  ON attendance_visits(employee_id, check_in_at);

CREATE TABLE IF NOT EXISTS attendance_leave_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL,
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Requested' CHECK(status IN ('Requested','Approved','Rejected')),
  requested_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT,
  reviewed_by TEXT,
  FOREIGN KEY(employee_id) REFERENCES employees(id)
);
CREATE INDEX IF NOT EXISTS idx_attendance_leave_employee_dates
  ON attendance_leave_requests(employee_id, from_date, to_date);
