IZM HOMA v17 billing update

Base: v16 daily-stock R-Qty/G-Qty fixed package.

Included:
- Delivery staff dashboard heading shows assigned batch/locality prefixes in brackets.
- Store and customer code numbers are stable ID-derived labels: S0001... and C0001...; shown beside batch numbers in master lists and available in billing code lookup fields.
- Code selection auto-selects the related store/customer and fills the associated batch/location details.
- Billing field order: supermarket Code No., Batch No., Store, Area, City, PO/Reference; direct customer Code No., Direct Customer, Customer Batch No.
- Removed the item-specific margin display field and Margin column from the billing item entry table; backend stored pricing calculation is retained.
- Added View Bill preview before Save Bill & Print.
- Kilometer reading, Delivery By and Payment Status are validated as required; supermarket Batch No. remains required.
- Printed invoice reorganized with tax invoice under the IZM HOMA brand, GSTIN/FSSAI nearby, invoice operational details aligned right, and a separated totals section with explicit labels.
- Billing header/field spacing and Qty/R-Qty/G-Qty column spacing adjusted.

No database migration is required. Code labels are generated from existing record IDs, so no data migration or new database columns are needed.

Deploy by extracting over the existing C:\IZM_HOMA project and running:
  cd C:\IZM_HOMA
  npx wrangler deploy
