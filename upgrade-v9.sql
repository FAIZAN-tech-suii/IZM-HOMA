-- IZM HOMA v9: item-specific margins, richer store/customer records, and analytics support
CREATE TABLE IF NOT EXISTS store_item_margins (
  store_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  margin_pct REAL NOT NULL DEFAULT 0,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (store_id, item_id)
);
CREATE TABLE IF NOT EXISTS customer_item_margins (
  customer_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  margin_pct REAL NOT NULL DEFAULT 0,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (customer_id, item_id)
);
ALTER TABLE stores ADD COLUMN contact_person TEXT;
ALTER TABLE stores ADD COLUMN phone TEXT;
ALTER TABLE stores ADD COLUMN email TEXT;
ALTER TABLE stores ADD COLUMN address TEXT;
ALTER TABLE stores ADD COLUMN pan_no TEXT;
ALTER TABLE stores ADD COLUMN company_name TEXT;
ALTER TABLE stores ADD COLUMN notes TEXT;
ALTER TABLE customers ADD COLUMN email TEXT;
ALTER TABLE customers ADD COLUMN alternate_phone TEXT;
ALTER TABLE customers ADD COLUMN aadhaar_no TEXT;
ALTER TABLE customers ADD COLUMN pan_no TEXT;
ALTER TABLE customers ADD COLUMN company_name TEXT;
ALTER TABLE customers ADD COLUMN contact_person TEXT;
ALTER TABLE customers ADD COLUMN city TEXT;
ALTER TABLE customers ADD COLUMN state TEXT;
ALTER TABLE customers ADD COLUMN pincode TEXT;
ALTER TABLE customers ADD COLUMN notes TEXT;
INSERT OR IGNORE INTO store_item_margins(store_id,item_id,margin_pct)
 SELECT s.id,i.id,COALESCE(s.margin_pct,0) FROM stores s CROSS JOIN items i WHERE s.active=1 AND i.active=1;
INSERT OR IGNORE INTO customer_item_margins(customer_id,item_id,margin_pct)
 SELECT c.id,i.id,0 FROM customers c CROSS JOIN items i;
-- Re-number every Banashankari store consistently as BNS1, BNS2, ... without unique-key collisions.
UPDATE stores SET batch_no='__BNS_TMP_'||id WHERE lower(city)='bengaluru' AND lower(area)='banashankari';
WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) seq
  FROM stores WHERE lower(city)='bengaluru' AND lower(area)='banashankari'
)
UPDATE stores SET batch_no='BNS'||(SELECT seq FROM numbered WHERE numbered.id=stores.id)
WHERE id IN (SELECT id FROM numbered);
UPDATE bill_context SET batch_no=(SELECT batch_no FROM stores WHERE stores.id=bill_context.store_id)
WHERE store_id IN (SELECT id FROM stores WHERE lower(city)='bengaluru' AND lower(area)='banashankari');
CREATE TABLE IF NOT EXISTS manual_challans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  challan_no TEXT UNIQUE,
  challan_date TEXT NOT NULL,
  destination TEXT NOT NULL,
  batch_no TEXT,
  delivery_employee_id INTEGER,
  status TEXT NOT NULL DEFAULT 'Prepared',
  notes TEXT,
  created_by TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS manual_challan_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  challan_id INTEGER NOT NULL,
  item_id INTEGER,
  item_name TEXT NOT NULL,
  unit TEXT,
  quantity REAL NOT NULL DEFAULT 0,
  rate REAL NOT NULL DEFAULT 0,
  amount REAL NOT NULL DEFAULT 0
);
