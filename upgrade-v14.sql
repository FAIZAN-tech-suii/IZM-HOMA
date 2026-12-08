-- IZM HOMA v14: biller identity, employee profile, and stock-aware production slots.
ALTER TABLE bills ADD COLUMN bill_by TEXT;
ALTER TABLE employees ADD COLUMN fathers_name TEXT;
ALTER TABLE employees ADD COLUMN aadhaar_no TEXT;
ALTER TABLE employees ADD COLUMN dob TEXT;
ALTER TABLE employees ADD COLUMN email TEXT;
ALTER TABLE employees ADD COLUMN emergency_contact TEXT;
ALTER TABLE employees ADD COLUMN employment_type TEXT DEFAULT 'Full-time';
ALTER TABLE employees ADD COLUMN address TEXT;
ALTER TABLE employees ADD COLUMN salary REAL NOT NULL DEFAULT 0;
ALTER TABLE employees ADD COLUMN joining_date TEXT;
ALTER TABLE employees ADD COLUMN notes TEXT;
ALTER TABLE employees ADD COLUMN photo_url TEXT;
ALTER TABLE batches ADD COLUMN stock_applied_qty REAL NOT NULL DEFAULT 0;
