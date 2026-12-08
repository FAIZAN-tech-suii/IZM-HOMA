-- IZM HOMA v11: customer locality batch numbers and contact details
ALTER TABLE customers ADD COLUMN area TEXT;
ALTER TABLE customers ADD COLUMN batch_no TEXT;
ALTER TABLE customers ADD COLUMN whatsapp_no TEXT;
ALTER TABLE stores ADD COLUMN whatsapp_no TEXT;
ALTER TABLE stores ADD COLUMN pincode TEXT;
ALTER TABLE expenses ADD COLUMN expense_by TEXT;
ALTER TABLE expenses ADD COLUMN paid_to TEXT;
ALTER TABLE expenses ADD COLUMN payment_mode TEXT;
ALTER TABLE expenses ADD COLUMN reference_no TEXT;
ALTER TABLE expenses ADD COLUMN receipt_no TEXT;
ALTER TABLE expenses ADD COLUMN tax_amount REAL DEFAULT 0;
ALTER TABLE expenses ADD COLUMN payment_status TEXT DEFAULT 'Paid';
ALTER TABLE expenses ADD COLUMN approved_by TEXT;
