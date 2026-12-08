-- v12 production slots: date-based unique slot numbers and flour usage fields.
ALTER TABLE batches ADD COLUMN atta_kg REAL NOT NULL DEFAULT 0;
ALTER TABLE batches ADD COLUMN maida_kg REAL NOT NULL DEFAULT 0;
ALTER TABLE batches ADD COLUMN total_kg REAL NOT NULL DEFAULT 0;
ALTER TABLE batches ADD COLUMN notes TEXT;
UPDATE batches SET total_kg=COALESCE(atta_kg,0)+COALESCE(maida_kg,0);
