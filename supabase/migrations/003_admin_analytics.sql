-- =============================================================================
-- 003: Real admin data
-- Aggregations for the admin dashboard, analytics and notifications run in the
-- DB (one round trip, no full-table downloads to the browser). All functions
-- are SECURITY INVOKER and also refuse non-admins explicitly.
--
-- "Revenue" = total_amount of orders not cancelled/refunded.
-- =============================================================================

-- audit_logs: always record the acting user, and stop clients spoofing it ----
ALTER TABLE public.audit_logs ALTER COLUMN user_id SET DEFAULT auth.uid();

DROP POLICY IF EXISTS audit_logs_insert ON public.audit_logs;
CREATE POLICY audit_logs_insert ON public.audit_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid());

-- Helps the low-stock lookup in admin_notifications().
CREATE INDEX IF NOT EXISTS idx_products_low_stock
  ON public.products(stock) WHERE is_active = TRUE;

-- -----------------------------------------------------------------------------
-- admin_dashboard_stats(p_days): KPIs for the last p_days (+ the previous
-- period for growth), a zero-filled daily series, and the 10 latest orders.
-- -----------------------------------------------------------------------------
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
    SELECT id, user_id, total_amount, status, created_at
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
    SELECT
      days.day,
      COALESCE(SUM(v.total_amount), 0) AS revenue,
      COUNT(v.id)                      AS orders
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
    SELECT
      o.id, o.total_amount, o.status, o.created_at,
      COALESCE(NULLIF(u.full_name, ''), u.email,
               NULLIF(TRIM(CONCAT(o.shipping_address->>'first_name', ' ',
                                  o.shipping_address->>'last_name')), '')) AS customer
    FROM orders o
    LEFT JOIN users u ON u.id = o.user_id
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
    'totalCustomers',  (SELECT COUNT(*) FROM users WHERE role = 'customer'),
    'totalProducts',   (SELECT COUNT(*) FROM products WHERE is_active),
    'series',          COALESCE((SELECT jsonb_agg(jsonb_build_object(
                          'date', s.day, 'revenue', s.revenue, 'orders', s.orders)
                          ORDER BY s.day) FROM series s), '[]'::jsonb),
    'statusBreakdown', COALESCE((SELECT jsonb_object_agg(sc.status, sc.count)
                          FROM status_counts sc), '{}'::jsonb),
    'recentOrders',    COALESCE((SELECT jsonb_agg(jsonb_build_object(
                          'id', r.id, 'customer', r.customer, 'amount', r.total_amount,
                          'status', r.status, 'date', r.created_at)
                          ORDER BY r.created_at DESC) FROM recent r), '[]'::jsonb)
  )
  INTO v_result
  FROM cur, prev;

  RETURN v_result;
END;
$$;

-- -----------------------------------------------------------------------------
-- admin_top_products(p_days, p_limit): best sellers by revenue in the period.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_top_products(
  p_days  INTEGER DEFAULT 30,
  p_limit INTEGER DEFAULT 5
)
RETURNS TABLE (
  product_id UUID,
  name       TEXT,
  image_url  TEXT,
  units      BIGINT,
  revenue    NUMERIC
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
    p.id,
    p.name,
    p.image_urls[1],
    SUM(oi.quantity)::BIGINT,
    SUM(oi.subtotal)
  FROM order_items oi
  JOIN orders   o ON o.id = oi.order_id
  JOIN products p ON p.id = oi.product_id
  WHERE o.status NOT IN ('cancelled', 'refunded')
    AND o.created_at >= CURRENT_DATE - (LEAST(GREATEST(COALESCE(p_days, 30), 1), 366) - 1)
  GROUP BY p.id, p.name, p.image_urls
  ORDER BY SUM(oi.subtotal) DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 5), 1), 50);
END;
$$;

-- -----------------------------------------------------------------------------
-- admin_notifications(p_low_stock, p_days): new orders + low-stock products.
-- -----------------------------------------------------------------------------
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
        SELECT o.id, o.total_amount, o.status, o.created_at,
               COALESCE(NULLIF(u.full_name, ''), u.email) AS customer
        FROM orders o
        LEFT JOIN users u ON u.id = o.user_id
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

REVOKE ALL ON FUNCTION public.admin_dashboard_stats(INTEGER)        FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_top_products(INTEGER, INTEGER)  FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_notifications(INTEGER, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats(INTEGER)        TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_top_products(INTEGER, INTEGER)  TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_notifications(INTEGER, INTEGER) TO authenticated;
