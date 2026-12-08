-- IZM HOMA v10: hide temporarily removed spice items from operational lists
-- Preserve item rows and historical bill_items for audit/invoice history.
-- Remove their per-store and per-customer margin records as requested.
UPDATE items SET active=0
WHERE lower(trim(name)) IN (
  'black pepper powder',
  'chilli powder',
  'coriander powder',
  'garam masala powder',
  'kashmiri chilli powder',
  'sambar masala powder'
);
DELETE FROM store_item_margins
WHERE item_id IN (SELECT id FROM items WHERE lower(trim(name)) IN (
  'black pepper powder', 'chilli powder', 'coriander powder',
  'garam masala powder', 'kashmiri chilli powder', 'sambar masala powder'
));
DELETE FROM customer_item_margins
WHERE item_id IN (SELECT id FROM items WHERE lower(trim(name)) IN (
  'black pepper powder', 'chilli powder', 'coriander powder',
  'garam masala powder', 'kashmiri chilli powder', 'sambar masala powder'
));
