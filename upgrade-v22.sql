-- v22: per-item, per-date old stock and store landmark.
ALTER TABLE stores ADD COLUMN landmark TEXT;

CREATE TABLE IF NOT EXISTS production_old_stock (
  item_id INTEGER NOT NULL,
  stock_date TEXT NOT NULL,
  quantity REAL NOT NULL DEFAULT 0,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(item_id, stock_date),
  FOREIGN KEY(item_id) REFERENCES items(id)
);

CREATE INDEX IF NOT EXISTS idx_production_old_stock_date ON production_old_stock(stock_date, item_id);
