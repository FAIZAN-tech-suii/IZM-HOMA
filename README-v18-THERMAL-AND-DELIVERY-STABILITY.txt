IZM HOMA v18 — POSBOX Thermal Printing + Delivery Stability

Based on v17 BILLING-PREVIEW-CODES.

Changes:
- Reworked invoice thermal print layout for standard 80mm POS thermal paper with 5mm page margins (70mm printable content width), suitable for POSBOX/browser thermal printing.
- Thermal print retains the invoice totals breakdown: Gross Amount (Before GST), Discount, GST (item-wise), and GRAND TOTAL. The old broad nth-child hiding rules that could hide totals have been removed.
- Thermal receipt shows compact item columns including Qty, R-Qty, G-Qty and Net Qty.
- Moved invoice operational details below GSTIN/FSSAI, under a FOR IZM HOMA heading, aligned left with consistent spacing: Invoice No., Date, Batch No., Delivery By, Bill By, Payment Status and Payment Date.
- Delivery dashboard polling now runs only while the delivery person is on the dashboard and the browser tab is visible. It updates delivery data without re-rendering/replacing the page DOM. It does not poll while Billing is open, preventing refreshes from overwriting an in-progress bill.

Deployment:
1. Back up the current C:\IZM_HOMA folder.
2. Extract this ZIP over C:\IZM_HOMA.
3. Run: npx wrangler deploy

No D1 migration is required. Existing database and Cloudflare secrets remain unchanged.

Thermal printing: select the Thermal Printer (80mm · 5mm margins) button in the invoice print window. In the browser print dialog, choose the POSBOX thermal printer and confirm paper width/scale settings supported by that printer/driver. Driver settings may override browser page sizing.
