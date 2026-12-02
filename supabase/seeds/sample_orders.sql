-- =============================================================================
-- SAMPLE ORDERS (demo data, NOT a migration) — fills the admin dashboard
-- Run AFTER sample_products.sql and migration 005, in the Supabase SQL Editor.
--
-- * Uses your existing customer accounts (sign up 1-2 test customers in the store first;
--   falls back to any user if there are no customers).
-- * ~36 orders spread over the last 60 days, mixed statuses and payment methods,
--   totals computed exactly like place_order (tax 10%, free shipping from 50, else 10).
-- * Card/PayPal payments are marked as TEST (mock gateway), like real test-mode checkouts.
-- * Stock is NOT changed (history only).
-- * Every seeded order has admin_notes = '[sample data]' so it can be removed (see bottom).
-- Re-running adds another batch.
-- =============================================================================

DO $$
DECLARE
  v_users     UUID[];
  v_products  UUID[];
  v_user      UUID;
  v_order     UUID;
  v_created   TIMESTAMPTZ;
  v_status    order_status;
  v_method    payment_method;
  v_pay       payment_status;
  v_subtotal  NUMERIC(12,2);
  v_tax       NUMERIC(12,2);
  v_shipping  NUMERIC(12,2);
  v_total     NUMERIC(12,2);
  v_name      TEXT;
  v_email     TEXT;
  v_r         DOUBLE PRECISION;
  v_items     INT;
  v_product   UUID;
  i           INT;
  k           INT;
  v_cities    TEXT[] := ARRAY['Amman','Riyadh','Dubai','Cairo','Doha','Istanbul','London','Berlin'];
BEGIN
  SELECT array_agg(id) INTO v_users FROM (
    SELECT id FROM public.users WHERE role = 'customer' ORDER BY created_at LIMIT 10
  ) u;
  IF v_users IS NULL THEN
    SELECT array_agg(id) INTO v_users FROM (SELECT id FROM public.users LIMIT 5) u;
  END IF;
  IF v_users IS NULL THEN
    RAISE NOTICE 'No users found. Sign up at least one account in the store, then run this again.';
    RETURN;
  END IF;

  SELECT array_agg(id) INTO v_products
  FROM public.products WHERE is_active AND sku LIKE 'SAMPLE-%' AND price > 0;
  IF v_products IS NULL THEN
    SELECT array_agg(id) INTO v_products FROM public.products WHERE is_active AND price > 0;
  END IF;
  IF v_products IS NULL THEN
    RAISE NOTICE 'No products found. Run sample_products.sql first.';
    RETURN;
  END IF;

  FOR i IN 1..36 LOOP
    v_user    := v_users[1 + (i % array_length(v_users, 1))];
    v_created := NOW() - (random() * INTERVAL '58 days') - INTERVAL '2 hours';

    -- Status mix: older orders are more likely to be finished.
    v_r := random();
    v_status := CASE
      WHEN v_created > NOW() - INTERVAL '3 days' AND v_r < 0.6 THEN 'pending'
      WHEN v_created > NOW() - INTERVAL '7 days' AND v_r < 0.6 THEN 'processing'
      WHEN v_r < 0.10 THEN 'cancelled'
      WHEN v_r < 0.22 THEN 'shipped'
      WHEN v_r < 0.30 THEN 'processing'
      WHEN v_r < 0.70 THEN 'delivered'
      WHEN v_r < 0.96 THEN 'completed'
      ELSE 'refunded'
    END;

    v_r := random();
    v_method := CASE WHEN v_r < 0.6 THEN 'credit_card' WHEN v_r < 0.75 THEN 'paypal' ELSE 'cash_on_delivery' END;

    v_pay := CASE
      WHEN v_status = 'cancelled' THEN CASE WHEN v_method = 'cash_on_delivery' THEN 'failed' ELSE 'refunded' END
      WHEN v_status = 'refunded'  THEN 'refunded'
      WHEN v_method = 'cash_on_delivery' THEN
        CASE WHEN v_status IN ('delivered','completed') THEN 'paid' ELSE 'pending' END
      WHEN v_status = 'pending' THEN 'pending'
      ELSE 'paid'
    END;

    SELECT COALESCE(NULLIF(full_name, ''), 'Test Customer'), email INTO v_name, v_email
    FROM public.users WHERE id = v_user;

    INSERT INTO public.orders (
      user_id, status, currency, shipping_address, billing_address, admin_notes,
      tracking_number, shipped_at, delivered_at, created_at
    ) VALUES (
      v_user, v_status, 'USD',
      jsonb_build_object(
        'first_name', split_part(v_name, ' ', 1),
        'last_name',  NULLIF(split_part(v_name, ' ', 2), ''),
        'email',      v_email,
        'address',    (10 + (random() * 180)::int) || ' Sample Street',
        'city',       v_cities[1 + (random() * (array_length(v_cities, 1) - 1))::int],
        'zip_code',   lpad(((random() * 89999)::int + 10000)::text, 5, '0'),
        'country',    'Sample'
      ),
      '{}'::jsonb,
      '[sample data]',
      CASE WHEN v_status IN ('shipped','delivered','completed','refunded')
           THEN 'TRK' || upper(substr(md5(random()::text), 1, 10)) END,
      CASE WHEN v_status IN ('shipped','delivered','completed','refunded')
           THEN v_created + INTERVAL '1 day' END,
      CASE WHEN v_status IN ('delivered','completed','refunded')
           THEN v_created + INTERVAL '4 days' END,
      v_created
    )
    RETURNING id INTO v_order;

    v_items := 1 + (random() * 2)::int;
    FOR k IN 1..v_items LOOP
      v_product := v_products[1 + (random() * (array_length(v_products, 1) - 1))::int];
      INSERT INTO public.order_items (order_id, product_id, quantity, unit_price, created_at)
      SELECT v_order, p.id, 1 + (random() * 1.4)::int, p.price, v_created
      FROM public.products p WHERE p.id = v_product;
    END LOOP;

    SELECT COALESCE(SUM(subtotal), 0) INTO v_subtotal FROM public.order_items WHERE order_id = v_order;
    v_tax      := ROUND(v_subtotal * 0.10, 2);
    v_shipping := CASE WHEN v_subtotal >= 50 THEN 0 ELSE 10 END;
    v_total    := v_subtotal + v_tax + v_shipping;

    UPDATE public.orders
    SET total_amount = v_total, tax_amount = v_tax, shipping_amount = v_shipping,
        billing_address = shipping_address
    WHERE id = v_order;

    INSERT INTO public.payments (order_id, amount, currency, method, status, transaction_id, payment_data, created_at)
    VALUES (
      v_order, v_total, 'USD', v_method, v_pay,
      CASE WHEN v_method <> 'cash_on_delivery' AND v_pay IN ('paid','refunded')
           THEN 'mock_seed_' || substr(md5(random()::text || i), 1, 14) END,
      CASE WHEN v_method = 'credit_card'
             THEN jsonb_build_object('mode','test','gateway','mock','maskedCard','•••• 4242','cardholderName', v_name)
           WHEN v_method = 'paypal'
             THEN jsonb_build_object('mode','test','gateway','mock','wallet','paypal_sandbox')
           ELSE '{}'::jsonb END,
      v_created
    );
  END LOOP;

  RAISE NOTICE 'Created 36 sample orders for % user(s).', array_length(v_users, 1);
END $$;

-- Check:
-- SELECT status, count(*), sum(total_amount) FROM public.orders WHERE admin_notes = '[sample data]' GROUP BY status;

-- Remove all sample orders (items and payments are deleted with them):
-- DELETE FROM public.orders WHERE admin_notes = '[sample data]';
