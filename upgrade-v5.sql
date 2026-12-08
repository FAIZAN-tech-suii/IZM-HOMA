-- IZM HOMA v5: store batch numbers, locality assignments, login audit and invoice context
ALTER TABLE stores ADD COLUMN batch_no TEXT;
ALTER TABLE bill_context ADD COLUMN batch_no TEXT;
ALTER TABLE employees ADD COLUMN assigned_areas TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN activity_id INTEGER;
CREATE TABLE IF NOT EXISTS login_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  display_name TEXT,
  role TEXT NOT NULL,
  login_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  logout_at TEXT,
  duration_seconds INTEGER NOT NULL DEFAULT 0
);
WITH coded AS (
  SELECT id, CASE
    WHEN lower(city)='bengaluru' AND lower(area)='banashankari' THEN 'BNS'
    WHEN lower(city)='bengaluru' AND lower(area)='frazer town' THEN 'FT'
    WHEN lower(city)='bengaluru' AND lower(area)='koramangala' THEN 'KOR'
    WHEN lower(city)='bengaluru' AND lower(area)='madiwala' THEN 'MDW'
    WHEN lower(city)='bengaluru' AND lower(area)='rt nagar' THEN 'RTN'
    WHEN lower(city)='bengaluru' AND lower(area)='shivajinagar' THEN 'SVJ'
    WHEN lower(city)='bengaluru' AND lower(area)='rajajinagar' THEN 'RJN'
    WHEN lower(city)='bengaluru' AND lower(area)='bel road' THEN 'BEL'
    WHEN lower(city)='bengaluru' AND lower(area)='kammanhalli' THEN 'KMH'
    WHEN lower(city)='bengaluru' AND lower(area)='richmond town' THEN 'RCT'
    WHEN lower(city)='bengaluru' AND lower(area)='austin town' THEN 'AST'
    WHEN lower(city)='bengaluru' AND lower(area)='indiranagar' THEN 'IND'
    WHEN lower(city)='mysore' THEN 'MYS'
    WHEN lower(city)='goa' THEN 'GOA'
    WHEN lower(city)='chennai' THEN 'CHN'
    WHEN lower(city)='mumbai' THEN 'MUM'
    WHEN lower(city)='bengaluru' THEN 'BLR'
    ELSE upper(substr(replace(replace(city,' ',''),'-',''),1,3)) END code
  FROM stores
), numbered AS (
  SELECT id, code, ROW_NUMBER() OVER(PARTITION BY code ORDER BY id) seq FROM coded
)
UPDATE stores SET batch_no=(SELECT code || seq FROM numbered WHERE numbered.id=stores.id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_stores_batch_no ON stores(batch_no);
-- Apply the locality assignments requested by the owner when these accounts already exist.
UPDATE employees SET assigned_areas='BNS,FT' WHERE lower(name) LIKE '%azam%';
UPDATE employees SET assigned_areas='KOR,MDW' WHERE lower(name) LIKE '%aziz pasha%' OR lower(name) LIKE '%aziz%';
UPDATE employees SET assigned_areas='RTN,SVJ' WHERE lower(name) LIKE '%syed%';
