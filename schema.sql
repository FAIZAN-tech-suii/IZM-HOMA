CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, display_name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'admin', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT, customer_type TEXT, address TEXT, gst_no TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT, unit TEXT, rate REAL DEFAULT 0, gst_rate REAL DEFAULT 0, stock_qty REAL DEFAULT 0, reorder_level REAL DEFAULT 0, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS batches (id INTEGER PRIMARY KEY AUTOINCREMENT, batch_no TEXT UNIQUE NOT NULL, item_id INTEGER, quantity REAL DEFAULT 0, produced_on TEXT, expiry_on TEXT, atta_kg REAL NOT NULL DEFAULT 0, maida_kg REAL NOT NULL DEFAULT 0, total_kg REAL NOT NULL DEFAULT 0, notes TEXT, stock_applied_qty REAL NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS stock (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id INTEGER, batch_id INTEGER, quantity REAL DEFAULT 0, reorder_level REAL DEFAULT 0);
CREATE TABLE IF NOT EXISTS employees (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, role TEXT, phone TEXT, active INTEGER DEFAULT 1, assigned_areas TEXT NOT NULL DEFAULT '', fathers_name TEXT, aadhaar_no TEXT, dob TEXT, email TEXT, emergency_contact TEXT, employment_type TEXT DEFAULT 'Full-time', address TEXT, salary REAL NOT NULL DEFAULT 0, joining_date TEXT, notes TEXT, photo_url TEXT, vehicle_no TEXT);
CREATE TABLE IF NOT EXISTS bills (id INTEGER PRIMARY KEY AUTOINCREMENT, invoice_no TEXT UNIQUE NOT NULL, bill_no TEXT, customer_id INTEGER, invoice_date TEXT NOT NULL, payment_date TEXT, amount REAL DEFAULT 0, status TEXT DEFAULT 'Pending', customer_type TEXT DEFAULT 'Individual', gst_no TEXT, order_type TEXT DEFAULT 'Delivery', delivery_employee_id INTEGER, reference_no TEXT, note TEXT, invoice_notes TEXT, kilometer_reading REAL, vehicle_no TEXT, landmark TEXT, gross_amount REAL DEFAULT 0, discount_pct REAL DEFAULT 0, discount_amount REAL DEFAULT 0, taxable_amount REAL DEFAULT 0, cgst_pct REAL DEFAULT 0, cgst_amount REAL DEFAULT 0, sgst_pct REAL DEFAULT 0, sgst_amount REAL DEFAULT 0, grand_total REAL DEFAULT 0, payment_mode TEXT, paid_amount REAL DEFAULT 0, balance_amount REAL DEFAULT 0, created_by TEXT, bill_by TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, edited_at TEXT, edited_by TEXT);
CREATE TABLE IF NOT EXISTS bill_items (id INTEGER PRIMARY KEY AUTOINCREMENT, bill_id INTEGER NOT NULL, item_id INTEGER NOT NULL, item_name TEXT NOT NULL, unit_type TEXT, rate REAL DEFAULT 0, sale_qty REAL DEFAULT 0, r_qty REAL DEFAULT 0, g_qty REAL DEFAULT 0, total_qty REAL DEFAULT 0, amount REAL DEFAULT 0, gst_rate REAL DEFAULT 0, taxable_amount REAL DEFAULT 0, cgst_amount REAL DEFAULT 0, sgst_amount REAL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS deliveries (id INTEGER PRIMARY KEY AUTOINCREMENT, bill_id INTEGER, employee_id INTEGER, challan_no TEXT, status TEXT DEFAULT 'Assigned', delivery_date TEXT, notes TEXT);
CREATE TABLE IF NOT EXISTS expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT, amount REAL DEFAULT 0, expense_date TEXT NOT NULL, notes TEXT);
CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY AUTOINCREMENT, bill_id INTEGER, amount REAL DEFAULT 0, payment_date TEXT NOT NULL, mode TEXT, reference TEXT, notes TEXT);
CREATE TABLE IF NOT EXISTS invoice_sequences (id INTEGER PRIMARY KEY CHECK(id=1), last_no INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO invoice_sequences(id,last_no) VALUES (1,0);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, username TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'owner', display_name TEXT, expires_at TEXT NOT NULL, activity_id INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS stock_movements (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id INTEGER NOT NULL, bill_id INTEGER, movement_type TEXT NOT NULL, quantity REAL NOT NULL, r_qty REAL DEFAULT 0, g_qty REAL DEFAULT 0, note TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
INSERT OR IGNORE INTO users (username, display_name, role) VALUES ('admin','Owner','owner');


-- IZM HOMA v3 master data + accounts
CREATE TABLE IF NOT EXISTS stores (id INTEGER PRIMARY KEY AUTOINCREMENT, city TEXT NOT NULL, area TEXT NOT NULL, name TEXT NOT NULL, margin_pct REAL NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, batch_no TEXT UNIQUE, gst_no TEXT, landmark TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(city,area,name));
CREATE TABLE IF NOT EXISTS item_prices (item_id INTEGER PRIMARY KEY, mrp REAL NOT NULL DEFAULT 0, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS bill_context (bill_id INTEGER PRIMARY KEY, city TEXT, area TEXT, store_id INTEGER, store_name TEXT, margin_pct REAL DEFAULT 0, batch_no TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS user_accounts (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL, employee_id INTEGER, active INTEGER NOT NULL DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Chennai','Royapetah','Royalty Store',15.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Rajajinagar','LuLu Supermarket',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Banashankari','RoyalMart',22.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Frazer Town','LuLu Supermarket',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','BEL Road','Mini Mart',14.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Banashankari','Plus Shopping Mart',17.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Chennai','Anna Nagar','Salman Stores',15.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Richmond Town','Ali Stores',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Mysore','Chamarajapuram','Jaswanth Stores',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Goa','Sao Tome, Panaji','Sam Stores',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Banashankari','Arun Stores',10.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','BEL Road','City Super Market',15.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','BEL Road','Family Super Mart',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Kammanhalli','Fresh World',25.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Banashankari','Grand Super Market',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Mysore','JSS Layout','Reddy Stores',23.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Goa','Campel, Panaji','Sentry Stores',22.5);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Chennai','Nungambakkam','Vijaya Stores',12.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Austin Town','Saif Super Mart',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Austin Town','Blue Roses HyperMart',15.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Frazer Town','Fasih Mart',22.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','RT Nagar','Darwin Stores',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Mysore','JSS Layout','Hash Stores',25.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Indiranagar','JZD Stores',20.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Koramangala','Susan Mart',15.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Bengaluru','Rajajinagar','RoyalMart',22.0);
INSERT OR IGNORE INTO stores(city,area,name,margin_pct) VALUES('Direct','Individual','Direct Customer',0.0);
INSERT OR IGNORE INTO items(name,category,unit,rate,gst_rate,stock_qty,reorder_level,active) VALUES('Lavaash','Food','Piece',0,18,0,0,1);
INSERT OR REPLACE INTO item_prices(item_id,mrp) SELECT id,100.0 FROM items WHERE name='Lavaash';
INSERT OR IGNORE INTO items(name,category,unit,rate,gst_rate,stock_qty,reorder_level,active) VALUES('Taftoon','Food','Piece',0,18,0,0,1);
INSERT OR REPLACE INTO item_prices(item_id,mrp) SELECT id,85.0 FROM items WHERE name='Taftoon';
INSERT OR IGNORE INTO items(name,category,unit,rate,gst_rate,stock_qty,reorder_level,active) VALUES('Fater','Food','Piece',0,18,0,0,1);
INSERT OR REPLACE INTO item_prices(item_id,mrp) SELECT id,80.0 FROM items WHERE name='Fater';
INSERT OR IGNORE INTO items(name,category,unit,rate,gst_rate,stock_qty,reorder_level,active) VALUES('Taimoosh','Food','Piece',0,18,0,0,1);
INSERT OR REPLACE INTO item_prices(item_id,mrp) SELECT id,75.0 FROM items WHERE name='Taimoosh';
INSERT OR IGNORE INTO items(name,category,unit,rate,gst_rate,stock_qty,reorder_level,active) VALUES('Kashmiri Chilli Powder','Food','Packet',0,18,0,0,1);
INSERT OR REPLACE INTO item_prices(item_id,mrp) SELECT id,70.0 FROM items WHERE name='Kashmiri Chilli Powder';
INSERT OR IGNORE INTO items(name,category,unit,rate,gst_rate,stock_qty,reorder_level,active) VALUES('Black Pepper Powder','Food','Packet',0,18,0,0,1);
INSERT OR REPLACE INTO item_prices(item_id,mrp) SELECT id,70.0 FROM items WHERE name='Black Pepper Powder';
INSERT OR IGNORE INTO items(name,category,unit,rate,gst_rate,stock_qty,reorder_level,active) VALUES('Sambar Masala Powder','Food','Packet',0,18,0,0,1);
INSERT OR REPLACE INTO item_prices(item_id,mrp) SELECT id,70.0 FROM items WHERE name='Sambar Masala Powder';

CREATE TABLE IF NOT EXISTS login_activity (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, display_name TEXT, role TEXT NOT NULL, login_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, logout_at TEXT, duration_seconds INTEGER NOT NULL DEFAULT 0);

WITH coded AS (SELECT id, CASE WHEN lower(city)='bengaluru' AND lower(area)='banashankari' THEN 'BNS' WHEN lower(city)='bengaluru' AND lower(area)='frazer town' THEN 'FT' WHEN lower(city)='bengaluru' AND lower(area)='koramangala' THEN 'KOR' WHEN lower(city)='bengaluru' AND lower(area)='madiwala' THEN 'MDW' WHEN lower(city)='bengaluru' AND lower(area)='rt nagar' THEN 'RTN' WHEN lower(city)='bengaluru' AND lower(area)='shivajinagar' THEN 'SVJ' WHEN lower(city)='bengaluru' AND lower(area)='rajajinagar' THEN 'RJN' WHEN lower(city)='bengaluru' AND lower(area)='bel road' THEN 'BEL' WHEN lower(city)='bengaluru' AND lower(area)='kammanhalli' THEN 'KMH' WHEN lower(city)='bengaluru' AND lower(area)='richmond town' THEN 'RCT' WHEN lower(city)='bengaluru' AND lower(area)='austin town' THEN 'AST' WHEN lower(city)='bengaluru' AND lower(area)='indiranagar' THEN 'IND' WHEN lower(city)='mysore' THEN 'MYS' WHEN lower(city)='goa' THEN 'GOA' WHEN lower(city)='chennai' THEN 'CHN' WHEN lower(city)='mumbai' THEN 'MUM' WHEN lower(city)='bengaluru' THEN 'BLR' ELSE upper(substr(replace(replace(city,' ',''),'-',''),1,3)) END code FROM stores), numbered AS (SELECT id,code,ROW_NUMBER() OVER(PARTITION BY code ORDER BY id) seq FROM coded) UPDATE stores SET batch_no=(SELECT code||seq FROM numbered WHERE numbered.id=stores.id) WHERE batch_no IS NULL;

CREATE TABLE IF NOT EXISTS delivery_daily_stock (employee_id INTEGER NOT NULL, stock_date TEXT NOT NULL, item_id INTEGER NOT NULL, qty_taken REAL NOT NULL DEFAULT 0, updated_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(employee_id, stock_date, item_id));
CREATE INDEX IF NOT EXISTS idx_delivery_daily_stock_date ON delivery_daily_stock(stock_date, employee_id);

CREATE TABLE IF NOT EXISTS delivery_notes (employee_id INTEGER PRIMARY KEY, note TEXT NOT NULL DEFAULT '', updated_at TEXT DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS delivery_temp_notes (employee_id INTEGER PRIMARY KEY, note TEXT NOT NULL DEFAULT '', updated_at TEXT DEFAULT CURRENT_TIMESTAMP, expires_at TEXT NOT NULL, FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS production_old_stock (item_id INTEGER NOT NULL, stock_date TEXT NOT NULL, quantity REAL NOT NULL DEFAULT 0, updated_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(item_id, stock_date), FOREIGN KEY(item_id) REFERENCES items(id));
CREATE INDEX IF NOT EXISTS idx_production_old_stock_date ON production_old_stock(stock_date, item_id);
CREATE INDEX IF NOT EXISTS idx_delivery_temp_notes_expires ON delivery_temp_notes(expires_at);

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
