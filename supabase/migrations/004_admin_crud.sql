-- =============================================================================
-- 004: Admin CRUD completeness
--  1. Storage buckets for catalog images (public read, admin-only write).
--  2. Role changes: only admins, never on yourself (closes a self-promotion hole:
--     users_update_own let any user set their own role).
--  3. Order status workflow + payment status, enforced in the DB.
--  4. cancel_my_order() for customers (direct UPDATE is admin-only).
-- =============================================================================

-- 1. STORAGE ------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('products',   'products',   TRUE, 4194304,
   ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif']),
  ('categories', 'categories', TRUE, 4194304,
   ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif'])
ON CONFLICT (id) DO UPDATE
SET public             = EXCLUDED.public,
    file_size_limit    = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public buckets serve files by URL without a SELECT policy, so listing stays
-- admin-only. Writes are admin-only.
DROP POLICY IF EXISTS catalog_images_admin_select ON storage.objects;
DROP POLICY IF EXISTS catalog_images_admin_insert ON storage.objects;
DROP POLICY IF EXISTS catalog_images_admin_update ON storage.objects;
DROP POLICY IF EXISTS catalog_images_admin_delete ON storage.objects;

CREATE POLICY catalog_images_admin_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('products', 'categories') AND public.is_admin());
CREATE POLICY catalog_images_admin_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('products', 'categories') AND public.is_admin());
CREATE POLICY catalog_images_admin_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id IN ('products', 'categories') AND public.is_admin())
  WITH CHECK (bucket_id IN ('products', 'categories') AND public.is_admin());
CREATE POLICY catalog_images_admin_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id IN ('products', 'categories') AND public.is_admin());

-- 2. ROLE GUARD ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- auth.uid() is NULL for the service role / SQL editor: allowed.
  IF NEW.role IS DISTINCT FROM OLD.role AND auth.uid() IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') THEN
      RAISE EXCEPTION 'Only admins can change roles' USING ERRCODE = '42501';
    END IF;
    IF NEW.id = auth.uid() THEN
      RAISE EXCEPTION 'You cannot change your own role' USING ERRCODE = '42501';
    END IF;
    PERFORM log_audit('user.role_changed', 'user', NEW.id::text,
                      jsonb_build_object('from', OLD.role, 'to', NEW.role));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_guard_role ON public.users;
CREATE TRIGGER trg_users_guard_role
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_role();

-- 3. ORDER WORKFLOW -----------------------------------------------------------
-- Internal: put an order's items back in stock. Not callable by clients.
CREATE OR REPLACE FUNCTION public._restock_order(p_order_id UUID)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE products p
  SET stock = p.stock + oi.quantity
  FROM order_items oi
  WHERE oi.order_id = p_order_id AND p.id = oi.product_id;
$$;
REVOKE ALL ON FUNCTION public._restock_order(UUID) FROM PUBLIC, anon, authenticated;

-- Allowed transitions (keep in sync with features/orders/order-status.config.ts):
--   pending    -> processing | cancelled
--   processing -> shipped    | cancelled
--   shipped    -> delivered
--   delivered  -> completed  | refunded
--   completed  -> refunded
-- cancelled / refunded are final.
CREATE OR REPLACE FUNCTION public.order_status_allowed(
  p_from public.order_status,
  p_to   public.order_status
)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT (p_from, p_to) IN (
    ('pending'::order_status,    'processing'::order_status),
    ('pending',    'cancelled'),
    ('processing', 'shipped'),
    ('processing', 'cancelled'),
    ('shipped',    'delivered'),
    ('delivered',  'completed'),
    ('delivered',  'refunded'),
    ('completed',  'refunded')
  );
$$;

CREATE OR REPLACE FUNCTION public.admin_set_order_status(
  p_order_id        UUID,
  p_status          public.order_status,
  p_tracking_number TEXT DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_from  public.order_status;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_order FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0002';
  END IF;
  v_from := v_order.status;

  IF v_from = p_status THEN
    RETURN v_order;
  END IF;

  IF NOT public.order_status_allowed(v_from, p_status) THEN
    RAISE EXCEPTION 'Cannot change order status from % to %', v_from, p_status
      USING ERRCODE = '22023';
  END IF;

  UPDATE orders
  SET status          = p_status,
      tracking_number = CASE WHEN p_status = 'shipped'
                             THEN COALESCE(NULLIF(TRIM(p_tracking_number), ''), tracking_number)
                             ELSE tracking_number END,
      shipped_at      = CASE WHEN p_status = 'shipped'   THEN NOW() ELSE shipped_at END,
      delivered_at    = CASE WHEN p_status = 'delivered' THEN NOW() ELSE delivered_at END
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  IF p_status = 'cancelled' THEN
    PERFORM public._restock_order(p_order_id);
    UPDATE payments
    SET status = CASE status WHEN 'paid'    THEN 'refunded'::payment_status
                             WHEN 'pending' THEN 'failed'::payment_status
                             ELSE status END
    WHERE order_id = p_order_id;
  ELSIF p_status = 'refunded' THEN
    UPDATE payments SET status = 'refunded' WHERE order_id = p_order_id AND status = 'paid';
  ELSIF p_status = 'delivered' THEN
    -- Cash on delivery is collected on delivery.
    UPDATE payments SET status = 'paid'
    WHERE order_id = p_order_id AND method = 'cash_on_delivery' AND status = 'pending';
  END IF;

  PERFORM log_audit('order.status_changed', 'order', p_order_id::text,
                    jsonb_build_object('from', v_from, 'to', p_status));
  RETURN v_order;
END;
$$;

-- pending -> paid | failed, failed -> paid | pending, paid -> refunded
CREATE OR REPLACE FUNCTION public.admin_set_payment_status(
  p_payment_id UUID,
  p_status     public.payment_status
)
RETURNS public.payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment public.payments;
  v_from    public.payment_status;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_payment FROM payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found' USING ERRCODE = 'P0002';
  END IF;
  v_from := v_payment.status;

  IF v_from = p_status THEN
    RETURN v_payment;
  END IF;

  IF (v_from, p_status) NOT IN (
    ('pending'::payment_status, 'paid'::payment_status),
    ('pending', 'failed'),
    ('failed',  'paid'),
    ('failed',  'pending'),
    ('paid',    'refunded')
  ) THEN
    RAISE EXCEPTION 'Cannot change payment status from % to %', v_from, p_status
      USING ERRCODE = '22023';
  END IF;

  UPDATE payments SET status = p_status WHERE id = p_payment_id
  RETURNING * INTO v_payment;

  PERFORM log_audit('payment.status_changed', 'payment', p_payment_id::text,
                    jsonb_build_object('order_id', v_payment.order_id,
                                       'from', v_from, 'to', p_status));
  RETURN v_payment;
END;
$$;

-- 4. CUSTOMER CANCEL ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_my_order(p_order_id UUID)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
BEGIN
  SELECT * INTO v_order FROM orders
  WHERE id = p_order_id AND user_id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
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

REVOKE ALL ON FUNCTION public.admin_set_order_status(UUID, public.order_status, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_set_payment_status(UUID, public.payment_status) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.cancel_my_order(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_order_status(UUID, public.order_status, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_payment_status(UUID, public.payment_status) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_my_order(UUID) TO authenticated;
