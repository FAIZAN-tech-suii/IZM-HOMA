-- IZM HOMA v16: track edited bills and daily factory stock per delivery person.
ALTER TABLE bills ADD COLUMN edited_at TEXT;
ALTER TABLE bills ADD COLUMN edited_by TEXT;
CREATE TABLE IF NOT EXISTS delivery_daily_stock (
  employee_id INTEGER NOT NULL,
  stock_date TEXT NOT NULL,
  item_id INTEGER NOT NULL,
  qty_taken REAL NOT NULL DEFAULT 0,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(employee_id, stock_date, item_id)
);
CREATE INDEX IF NOT EXISTS idx_delivery_daily_stock_date ON delivery_daily_stock(stock_date, employee_id);
