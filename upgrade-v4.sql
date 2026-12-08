-- IZM HOMA v4 billing + GST + access upgrade
ALTER TABLE bill_items ADD COLUMN gst_rate REAL DEFAULT 18;
ALTER TABLE bill_items ADD COLUMN taxable_amount REAL DEFAULT 0;
ALTER TABLE bill_items ADD COLUMN cgst_amount REAL DEFAULT 0;
ALTER TABLE bill_items ADD COLUMN sgst_amount REAL DEFAULT 0;
UPDATE items SET gst_rate=18 WHERE gst_rate IS NULL OR gst_rate<=0;
UPDATE bill_items SET gst_rate=18 WHERE gst_rate IS NULL OR gst_rate<=0;
