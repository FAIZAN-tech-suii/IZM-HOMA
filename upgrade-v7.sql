-- v7: store GSTIN placeholder support. Values are explicitly dummy placeholders and must be replaced with verified GSTINs before tax use.
ALTER TABLE stores ADD COLUMN gst_no TEXT;
UPDATE stores SET gst_no =
  (CASE
    WHEN lower(city) LIKE '%chennai%' THEN '33'
    WHEN lower(city) LIKE '%goa%' THEN '30'
    WHEN lower(city) LIKE '%mumbai%' OR lower(city) LIKE '%maharashtra%' THEN '27'
    ELSE '29'
  END) || 'DUMMY' || printf('%04d', id) || 'X1Z5'
WHERE gst_no IS NULL OR trim(gst_no) = '';
