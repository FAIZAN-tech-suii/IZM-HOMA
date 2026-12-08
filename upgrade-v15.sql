-- IZM HOMA v15: explicit payment date on invoices.
ALTER TABLE bills ADD COLUMN payment_date TEXT;
UPDATE bills SET payment_date = COALESCE((SELECT MAX(p.payment_date) FROM payments p WHERE p.bill_id=bills.id), invoice_date) WHERE payment_date IS NULL;
