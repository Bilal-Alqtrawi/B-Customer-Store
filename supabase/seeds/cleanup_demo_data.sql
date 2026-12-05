-- cleanup_demo_data.sql (Phase 12 go-live). NOT a migration: run once in the SQL editor
-- before real customers. Step 1 only shows what would go; step 2 deletes it.
--
-- Removes: lorem-ipsum orders BC-100001..BC-100005, every order marked '[sample data]'
-- (seeds/sample_orders.sql), and the demo product "Mechelle Perkins".
-- Order items and payments go with their order (ON DELETE CASCADE).
-- Sample catalogue (SKU SAMPLE-*) has its own DELETE at the end of seeds/sample_products.sql.

-- 1) Preview -------------------------------------------------------------------------
SELECT order_number, customer_email, total_amount, status, admin_notes, created_at
FROM public.orders
WHERE order_number IN ('BC-100001','BC-100002','BC-100003','BC-100004','BC-100005')
   OR admin_notes = '[sample data]'
ORDER BY created_at;

SELECT id, name, sku, is_active,
       (SELECT count(*) FROM public.order_items oi WHERE oi.product_id = p.id) AS order_lines
FROM public.products p
WHERE name = 'Mechelle Perkins';

-- 2) Delete (select from here to the end and run) ------------------------------------
BEGIN;

DELETE FROM public.orders
WHERE order_number IN ('BC-100001','BC-100002','BC-100003','BC-100004','BC-100005')
   OR admin_notes = '[sample data]';

-- Delete the product if no real order uses it; otherwise only hide it from the store.
DELETE FROM public.products p
WHERE p.name = 'Mechelle Perkins'
  AND NOT EXISTS (SELECT 1 FROM public.order_items oi WHERE oi.product_id = p.id);

UPDATE public.products SET is_active = false WHERE name = 'Mechelle Perkins';

COMMIT;
