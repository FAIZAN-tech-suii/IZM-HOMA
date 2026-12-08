IZM HOMA - v16 delivery stock display patch

This package is based on the v16 DELIVERY-CALCULATOR-NOTES release.

Fixes:
- Factory stock table now lists only item rows entered by the logged-in delivery person for today's date.
- No full active-item master list is shown in the stock summary.
- Today's assigned bills contribute Sold Qty, R-Qty and G-Qty columns.
- Used (Net Qty) = Sold Qty - R-Qty - G-Qty.
- Remaining = max(0, Qty Taken Today - Used (Net Qty)).
- Stock save no longer references the optional updated_at column, avoiding the live D1 schema mismatch.
- Stock save uses update-then-insert, avoiding reliance on a particular legacy unique constraint.

Deployment:
1. Back up C:\IZM_HOMA.
2. Extract this ZIP over the existing C:\IZM_HOMA project files.
3. Run: cd C:\IZM_HOMA
4. Run: npx wrangler deploy

No D1 migration is required for this patch. It assumes the qty_taken column is already present, as indicated by the latest reported live error (the error has moved to updated_at).
Do not run schema.sql or old migrations against the existing production database.
