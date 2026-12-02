-- =============================================================================
-- 007: Guest checkout (customers have no accounts)
--
-- Orders are created by the Next.js server (Server Action) with the service
-- role key. Every guest_* function below is callable by service_role ONLY:
-- the browser (anon) and signed-in admins cannot call them directly.
-- Pricing rules must match src/storefront/lib/constants.ts
-- (TAX_RATE 0.10, free shipping from 50, otherwise 10).
-- =============================================================================

-- 1. ORDERS: guest contact + human-friendly number ----------------------------
ALTER TABLE public.orders ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_name  TEXT,
  ADD COLUMN IF NOT EXISTS customer_email TEXT,
  ADD COLUMN IF NOT EXISTS customer_phone TEXT;

CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 100001;

-- Volatile default: existing rows get their own number when the column is added.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_number TEXT NOT NULL
  DEFAULT ('BC-' || nextval('public.order_number_seq'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON public.orders(lower(customer_email));

-- Old account orders: copy the contact details so the admin sees one shape.
UPDATE public.orders o
SET customer_name  = COALESCE(o.customer_name, NULLIF(u.full_name, '')),
    customer_email = COALESCE(o.customer_email, lower(u.email)),
    customer_phone = COALESCE(o.customer_phone, u.phone_number)
FROM public.users u
WHERE u.id = o.user_id AND o.customer_email IS NULL;

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_has_customer;
ALTER TABLE public.orders ADD CONSTRAINT orders_has_customer
  CHECK (user_id IS NOT NULL OR customer_email IS NOT NULL);

-- 2. place_guest_order ---------------------------------------------------------
--   p_items:    [{ "product_id": uuid, "quantity": int }]  (1..50 lines, qty 1..99)
--   p_customer: { "name", "email", "phone" }
CREATE OR REPLACE FUNCTION public.place_guest_order(
  p_items            JSONB,
  p_customer         JSONB,
  p_shipping_address JSONB,
  p_payment_method   public.payment_method,
  p_payment_data     JSONB DEFAULT '{}'::jsonb,
  p_notes            TEXT  DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order    public.orders;
  v_subtotal NUMERIC(12,2);
  v_tax      NUMERIC(12,2);
  v_shipping NUMERIC(12,2);
  v_total    NUMERIC(12,2);
  v_masked   TEXT;
  v_pay_data JSONB;
  v_name     TEXT := LEFT(TRIM(p_customer->>'name'), 120);
  v_email    TEXT := LOWER(LEFT(TRIM(p_customer->>'email'), 254));
  v_phone    TEXT := LEFT(TRIM(p_customer->>'phone'), 30);
BEGIN
  IF COALESCE(v_name, '') = '' OR v_email IS NULL OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     OR COALESCE(v_phone, '') = '' THEN
    RAISE EXCEPTION 'Customer name, email and phone are required' USING ERRCODE = '22023';
  END IF;

  IF p_shipping_address IS NULL OR jsonb_typeof(p_shipping_address) <> 'object'
     OR p_shipping_address = '{}'::jsonb THEN
    RAISE EXCEPTION 'Shipping address is required' USING ERRCODE = '22023';
  END IF;

  IF p_payment_method IS NULL THEN
    RAISE EXCEPTION 'Payment method is required' USING ERRCODE = '22023';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Cart is empty' USING ERRCODE = '22023';
  END IF;

  -- Normalise the lines (merge duplicates) into a temp table.
  CREATE TEMP TABLE _lines ON COMMIT DROP AS
  SELECT (e->>'product_id')::uuid AS product_id, SUM((e->>'quantity')::int) AS quantity
  FROM jsonb_array_elements(p_items) e
  GROUP BY 1;

  IF EXISTS (SELECT 1 FROM _lines WHERE quantity IS NULL OR quantity < 1 OR quantity > 99) THEN
    RAISE EXCEPTION 'Invalid quantity' USING ERRCODE = '22023';
  END IF;

  -- Lock the products in a fixed order (avoids deadlocks between checkouts).
  PERFORM 1 FROM products p
  WHERE p.id IN (SELECT product_id FROM _lines)
  ORDER BY p.id
  FOR UPDATE;

  IF EXISTS (
    SELECT 1 FROM _lines l
    LEFT JOIN products p ON p.id = l.product_id
    WHERE p.id IS NULL OR NOT p.is_active OR p.stock < l.quantity
  ) THEN
    RAISE EXCEPTION 'One or more items are out of stock' USING ERRCODE = 'P0001';
  END IF;

  -- Prices come from products, never from the client.
  SELECT COALESCE(SUM(l.quantity * p.price), 0) INTO v_subtotal
  FROM _lines l JOIN products p ON p.id = l.product_id;

  v_tax      := ROUND(v_subtotal * 0.10, 2);
  v_shipping := CASE WHEN v_subtotal >= 50 THEN 0 ELSE 10 END;
  v_total    := v_subtotal + v_tax + v_shipping;

  INSERT INTO orders (
    user_id, customer_name, customer_email, customer_phone,
    status, total_amount, shipping_amount, tax_amount, discount_amount, currency,
    shipping_address, billing_address, notes
  )
  VALUES (
    NULL, v_name, v_email, v_phone,
    'pending', v_total, v_shipping, v_tax, 0, 'USD',
    p_shipping_address, p_shipping_address, LEFT(p_notes, 1000)
  )
  RETURNING * INTO v_order;

  INSERT INTO order_items (order_id, product_id, quantity, unit_price)
  SELECT v_order.id, l.product_id, l.quantity, p.price
  FROM _lines l JOIN products p ON p.id = l.product_id;

  UPDATE products p SET stock = p.stock - l.quantity
  FROM _lines l WHERE p.id = l.product_id;

  -- Keep only safe, display-only payment fields (never a full card number).
  v_masked := p_payment_data->>'maskedCard';
  IF v_masked IS NOT NULL AND v_masked !~ '^\*{4}-\*{4}-\*{4}-\d{4}$' THEN
    v_masked := NULL;
  END IF;

  v_pay_data := jsonb_strip_nulls(jsonb_build_object(
    'method',         p_payment_method,
    'cardholderName', LEFT(p_payment_data->>'cardholderName', 100),
    'maskedCard',     v_masked,
    'expiryDate',     CASE WHEN (p_payment_data->>'expiryDate') ~ '^\d{2}/\d{2}$'
                           THEN p_payment_data->>'expiryDate' END
  ));

  INSERT INTO payments (order_id, amount, currency, method, status, transaction_id, payment_data)
  VALUES (
    v_order.id, v_total, 'USD', p_payment_method, 'pending',
    'TXN-' || UPPER(REPLACE(gen_random_uuid()::text, '-', '')),
    v_pay_data
  );

  PERFORM log_audit('order.placed', 'order', v_order.id::text,
                    jsonb_build_object('total', v_total, 'method', p_payment_method, 'guest', true));

  RETURN v_order;
END;
$$;

-- 3. guest_confirm_mock_payment (test mode capture) ----------------------------
CREATE OR REPLACE FUNCTION public.guest_confirm_mock_payment(
  p_order_id  UUID,
  p_email     TEXT,
  p_reference TEXT DEFAULT NULL
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order   public.orders;
  v_payment public.payments;
BEGIN
  IF NOT COALESCE((SELECT mock_payments_enabled FROM app_settings WHERE id), FALSE) THEN
    RAISE EXCEPTION 'Test payments are turned off' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_order FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND OR v_order.customer_email IS DISTINCT FROM LOWER(TRIM(p_email)) THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Order is not awaiting payment' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_payment FROM payments
  WHERE order_id = p_order_id AND status = 'pending' AND method IN ('credit_card', 'paypal')
  ORDER BY created_at DESC LIMIT 1
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No pending online payment for this order' USING ERRCODE = 'P0002';
  END IF;

  UPDATE payments
  SET status         = 'paid',
      transaction_id = 'mock_' || COALESCE(
                         NULLIF(regexp_replace(COALESCE(p_reference, ''), '[^A-Za-z0-9_]', '', 'g'), ''),
                         replace(gen_random_uuid()::text, '-', '')
                       ),
      payment_data   = COALESCE(payment_data, '{}'::jsonb)
                       || jsonb_build_object('mode', 'test', 'gateway', 'mock', 'captured_at', NOW())
  WHERE id = v_payment.id
  RETURNING * INTO v_payment;

  UPDATE orders SET status = 'processing' WHERE id = p_order_id;

  PERFORM log_audit('payment.mock_captured', 'order', p_order_id::text,
                    jsonb_build_object('payment_id', v_payment.id, 'amount', v_payment.amount));
  RETURN v_payment;
END;
$$;

-- 4. guest_cancel_order --------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guest_cancel_order(p_order_id UUID, p_email TEXT)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
BEGIN
  SELECT * INTO v_order FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND OR v_order.customer_email IS DISTINCT FROM LOWER(TRIM(p_email)) THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Only pending orders can be cancelled' USING ERRCODE = '22023';
  END IF;

  UPDATE orders SET status = 'cancelled' WHERE id = p_order_id RETURNING * INTO v_order;
  PERFORM public._restock_order(p_order_id);
  UPDATE payments SET status = 'failed' WHERE order_id = p_order_id AND status = 'pending';
  PERFORM log_audit('order.cancelled_by_customer', 'order', p_order_id::text, '{}'::jsonb);

  RETURN v_order;
END;
$$;

REVOKE ALL ON FUNCTION public.place_guest_order(JSONB, JSONB, JSONB, public.payment_method, JSONB, TEXT)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guest_confirm_mock_payment(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guest_cancel_order(UUID, TEXT)              FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_guest_order(JSONB, JSONB, JSONB, public.payment_method, JSONB, TEXT)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.guest_confirm_mock_payment(UUID, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.guest_cancel_order(UUID, TEXT)              TO service_role;

-- 5. Admin analytics: customers come from orders now ---------------------------
CREATE OR REPLACE FUNCTION public.admin_dashboard_stats(p_days INTEGER DEFAULT 30)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_days  INTEGER := LEAST(GREATEST(COALESCE(p_days, 30), 1), 366);
  v_from  DATE    := CURRENT_DATE - (v_days - 1);
  v_prev  DATE    := v_from - v_days;
  v_result JSONB;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  WITH valid AS (
    SELECT id, total_amount, status, created_at
    FROM orders
    WHERE status NOT IN ('cancelled', 'refunded')
  ),
  cur AS (
    SELECT COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS orders
    FROM valid WHERE created_at >= v_from
  ),
  prev AS (
    SELECT COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS orders
    FROM valid WHERE created_at >= v_prev AND created_at < v_from
  ),
  days AS (
    SELECT d::date AS day
    FROM generate_series(v_from, CURRENT_DATE, INTERVAL '1 day') AS d
  ),
  series AS (
    SELECT days.day, COALESCE(SUM(v.total_amount), 0) AS revenue, COUNT(v.id) AS orders
    FROM days
    LEFT JOIN valid v ON v.created_at::date = days.day
    GROUP BY days.day
    ORDER BY days.day
  ),
  status_counts AS (
    SELECT status, COUNT(*) AS count
    FROM orders WHERE created_at >= v_from
    GROUP BY status
  ),
  recent AS (
    SELECT o.id, o.order_number, o.total_amount, o.status, o.created_at,
           COALESCE(NULLIF(o.customer_name, ''), o.customer_email) AS customer
    FROM orders o
    ORDER BY o.created_at DESC
    LIMIT 10
  )
  SELECT jsonb_build_object(
    'days',            v_days,
    'totalRevenue',    cur.revenue,
    'prevRevenue',     prev.revenue,
    'periodOrders',    cur.orders,
    'prevOrders',      prev.orders,
    'avgOrderValue',   CASE WHEN cur.orders > 0 THEN ROUND(cur.revenue / cur.orders, 2) ELSE 0 END,
    'totalOrders',     (SELECT COUNT(*) FROM orders),
    'totalCustomers',  (SELECT COUNT(DISTINCT lower(customer_email)) FROM orders WHERE customer_email IS NOT NULL),
    'totalProducts',   (SELECT COUNT(*) FROM products WHERE is_active),
    'series',          COALESCE((SELECT jsonb_agg(jsonb_build_object(
                          'date', s.day, 'revenue', s.revenue, 'orders', s.orders)
                          ORDER BY s.day) FROM series s), '[]'::jsonb),
    'statusBreakdown', COALESCE((SELECT jsonb_object_agg(sc.status, sc.count)
                          FROM status_counts sc), '{}'::jsonb),
    'recentOrders',    COALESCE((SELECT jsonb_agg(jsonb_build_object(
                          'id', r.id, 'orderNumber', r.order_number, 'customer', r.customer,
                          'amount', r.total_amount, 'status', r.status, 'date', r.created_at)
                          ORDER BY r.created_at DESC) FROM recent r), '[]'::jsonb)
  )
  INTO v_result
  FROM cur, prev;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_notifications(
  p_low_stock INTEGER DEFAULT 5,
  p_days      INTEGER DEFAULT 7
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN jsonb_build_object(
    'newOrders', COALESCE((
      SELECT jsonb_agg(x ORDER BY x.created_at DESC)
      FROM (
        SELECT o.id, o.order_number, o.total_amount, o.status, o.created_at,
               COALESCE(NULLIF(o.customer_name, ''), o.customer_email) AS customer
        FROM orders o
        WHERE o.status = 'pending'
          AND o.created_at >= NOW() - make_interval(days => GREATEST(COALESCE(p_days, 7), 1))
        ORDER BY o.created_at DESC
        LIMIT 20
      ) x
    ), '[]'::jsonb),
    'lowStock', COALESCE((
      SELECT jsonb_agg(x ORDER BY x.stock, x.name)
      FROM (
        SELECT id, name, stock, image_urls[1] AS image_url
        FROM products
        WHERE is_active AND stock <= GREATEST(COALESCE(p_low_stock, 5), 0)
        ORDER BY stock, name
        LIMIT 20
      ) x
    ), '[]'::jsonb)
  );
END;
$$;

-- 6. Admin customers list (from orders) ----------------------------------------
CREATE OR REPLACE FUNCTION public.admin_customers()
RETURNS TABLE (
  email        TEXT,
  name         TEXT,
  phone        TEXT,
  orders_count BIGINT,
  total_spent  NUMERIC,
  first_order  TIMESTAMPTZ,
  last_order   TIMESTAMPTZ,
  last_address JSONB
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    lower(o.customer_email),
    (ARRAY_AGG(o.customer_name  ORDER BY o.created_at DESC))[1],
    (ARRAY_AGG(o.customer_phone ORDER BY o.created_at DESC))[1],
    COUNT(*),
    COALESCE(SUM(o.total_amount) FILTER (WHERE o.status NOT IN ('cancelled', 'refunded')), 0),
    MIN(o.created_at),
    MAX(o.created_at),
    (ARRAY_AGG(o.shipping_address ORDER BY o.created_at DESC))[1]
  FROM orders o
  WHERE o.customer_email IS NOT NULL
  GROUP BY lower(o.customer_email)
  ORDER BY MAX(o.created_at) DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_customers() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_customers() TO authenticated;
