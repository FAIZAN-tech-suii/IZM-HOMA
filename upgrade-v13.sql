-- v13: store the optional odometer / kilometer reading on each invoice.
ALTER TABLE bills ADD COLUMN kilometer_reading REAL;
