# IZM HOMA Business Tool — v16

## What's new in v16
- Fixed delivery auto-refresh so it does not re-render Billing while a bill is being entered; the 30-second refresh is skipped while the billing form is open.
- Narrowed Rate, Qty, R-Qty and G-Qty inputs to reduce horizontal scrolling.
- Saved invoice/payment edits are marked with editor and timestamp, and shown in separate Edited Bills panels for owners/managers and delivery users, including status, payment date, mode and amount.
- Delivery dashboard now has daily factory stock intake by item and shows remaining stock after subtracting net billed quantities (Qty − R-Qty − G-Qty).
- Fixed today's collection summary to total the assigned delivery records' live unpaid balances; added today's paid totals and bill counts grouped by payment mode.
- Added Print Filtered Payments, which prints only bills matching the currently selected payment-date range.
- Added a Built by JZD Technologies footer on each app page, linking to https://www.jzdtechnologies.com.

## What's new in v15
- Delivery staff can add customers from the Customers tab. Creation is restricted to the delivery person's assigned locality prefixes; customer editing/deletion remains owner/manager-only.
- Added From/To calendar filters to billing history, payment ledger, and expenses; Reports already has its shared date range.
- Delivery dashboard now has an expandable list of assigned unpaid supermarket invoices. Delivery staff can record a later payment date, status, mode, and reference.
- Added saved Edit Invoice action for invoice date, order type, Bill By, invoice reference/notes, kilometer reading, and delivery assignment. Payment details have a separate Edit Payment / Save action.
- Added Payment Date beside Payment Status on the bill form. It defaults to today and is saved separately from the bill date; printed invoices show both dates.
- Billing and Manage Master table layouts are constrained to their content boundaries on mobile and use horizontal scrolling for wide tables instead of forcing the whole page to zoom out.
- Production graph uses a deterministic distinct colour per item/unit, and payment-mode donut colours are generated per mode so added modes receive their own colour.

## Deploy
1. Extract this ZIP over the existing `C:\IZM_HOMA` project files. Keep your existing secrets and Cloudflare configuration.
2. Back up production D1:

   ```bat
   cd C:\IZM_HOMA
   npx wrangler d1 export izm-homa-business-db --remote --output=./backup-before-v15.sql
   ```

3. Apply the v16 migration once:

   ```bat
   npx wrangler d1 execute izm-homa-business-db --remote --file=upgrade-v16.sql
   ```

   If you have not yet deployed v15, apply `upgrade-v15.sql` first, then `upgrade-v16.sql`. Do not apply either migration twice.

4. Deploy:

   ```bat
   npx wrangler deploy
   ```

Do not rerun `schema.sql` or earlier upgrade scripts against the existing production database. v15 adds `bills.payment_date`; v16 adds bill edit metadata and the daily factory stock table. Each migration should be applied only once.

## Validation
JavaScript syntax and ZIP integrity checked. The v14 schema plus `upgrade-v15.sql` was tested with SQLite, and the bill insert column/placeholder counts were checked. This package has not been deployed to the live Cloudflare account. Test invoice/payment edits and delivery role access after deployment before relying on them for accounting.


## v19 updates
- Permanent delivery notes are stored in D1 and shared between each delivery person and owner/manager.
- Vehicle number is captured with the bill and saved on the invoice record.
- Deactivated supermarkets remain visible in Manage Master with a red DEACTIVATED indicator; they remain excluded from billing selection.
- Recent Bills date controls show DD/MM/YYYY helper labels on mobile.
- Billing row delete controls and panel spacing are tightened; tab headings use a pale gold-to-blue treatment.

### v19 database migration
Back up the production D1 database, then apply `upgrade-v19.sql` once before deploying. Do not rerun it because SQLite `ALTER TABLE` adds the vehicle column only once.

### Deploy v19
1. Back up the existing project folder and remote D1 database.
2. Extract this package over the existing project.
3. Apply the v19 migration exactly once: `npx wrangler d1 execute izm-homa-business-db --remote --file=upgrade-v19.sql`
4. Deploy: `npx wrangler deploy`
The migration creates the shared `delivery_notes` table and adds `bills.vehicle_no`. Do not run it a second time.

## v22 updates
- Manage Master > Batches now records Old Stock once per item and date. Saving it adjusts current item inventory by the change and records a stock movement.
- Batch/slot views include date and Taftoon/Lavash filters and daily totals combining produced quantity with Old Stock.
- Factory Dispatch Entry filters production slots by date and item type; Stocks Sent Out shows separate Taftoon and Lavash totals for the active date/search filters.
- Stores now include a Landmark field.

### v22 database update
Back up the production D1 database first. For an existing database maintained with the versioned upgrade scripts, apply `upgrade-v22.sql` exactly once:

```powershell
npx wrangler d1 execute izm-homa-business-db --remote --file=upgrade-v22.sql
```

The script adds `stores.landmark` and creates the per-item/date Old Stock table. Do not run it a second time. Migration `0007_old_stock_and_store_landmark.sql` contains the same update for databases whose Wrangler migration history is being used; do not apply both to the same database.

## v23 billing updates
- Renamed the generated bill identifier to **Invoice Number** and added a separate optional **Bill No** field for manually entered numbers.
- The manual Bill No is saved with each bill, included on printed invoices, searchable in bill history, and editable with invoice details.

### v23 database update
Back up the production D1 database first. For an existing database maintained with the versioned upgrade scripts, apply `upgrade-v23.sql` exactly once:

```powershell
npx wrangler d1 execute izm-homa-business-db --remote --file=upgrade-v23.sql
```

`migrations/0008_manual_bill_number.sql` contains the same schema change for databases managed through Wrangler migrations. Use only one migration path for a database.

## v24 attendance module
- Delivery users have separate Check In / Check Out, Request Leave and My History home cards. Check-in records location and an app-generated device ID; only one visit can remain open per delivery user.
- Admins and managers can use **Manage Attendance** after Expenses to review hours, visits, absences and leave, approve/reject requests, export CSV, and view employee daily/monthly reports.
- Existing delivery assignment and billing flows are unchanged.

### v24 database update
Back up the production D1 database first, then apply `upgrade-v24.sql` exactly once for databases maintained with the versioned upgrade scripts:

```powershell
npx wrangler d1 execute izm-homa-business-db --remote --file=upgrade-v24.sql
```

`migrations/0009_attendance.sql` provides the equivalent update for Wrangler migration-managed databases. Use only one migration path per database, then deploy with `npx wrangler deploy`.
