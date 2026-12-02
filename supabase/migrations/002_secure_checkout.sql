-- =============================================================================
-- 002: Secure checkout
-- Customers can no longer insert orders / order_items / payments directly.
-- Checkout goes through place_order(), which reads prices from products,
-- checks and decrements stock, builds the order from the caller's cart,
-- creates a pending payment and clears the cart in one transaction.
-- Pricing rules must match src/storefront/lib/constants.ts
-- (TAX_RATE 0.10, free shipping from 50, otherwise 10).
-- =============================================================================

-- Remove customer INSERT paths ------------------------------------------------
DROP POLICY IF EXISTS orders_own_insert   ON public.orders;
DROP POLICY IF EXISTS order_items_insert  ON public.order_items;
DROP POLICY IF EXISTS payments_insert     ON public.payments;

-- place_order -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.place_order(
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
  v_user       UUID := auth.uid();
  v_cart_id    UUID;
  v_order      public.orders;
  v_subtotal   NUMERIC(12,2);
  v_tax        NUMERIC(12,2);
  v_shipping   NUMERIC(12,2);
  v_total      NUMERIC(12,2);
  v_masked     TEXT;
  v_pay_data   JSONB;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '28000';
  END IF;

  IF p_shipping_address IS NULL OR jsonb_typeof(p_shipping_address) <> 'object'
     OR p_shipping_address = '{}'::jsonb THEN
    RAISE EXCEPTION 'Shipping address is required' USING ERRCODE = '22023';
  END IF;

  IF p_payment_method IS NULL THEN
    RAISE EXCEPTION 'Payment method is required' USING ERRCODE = '22023';
  END IF;

  -- Lock the caller's cart so two checkouts cannot run on it at once.
  SELECT id INTO v_cart_id FROM carts WHERE user_id = v_user FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cart not found' USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM cart_items WHERE cart_id = v_cart_id) THEN
    RAISE EXCEPTION 'Cart is empty' USING ERRCODE = '22023';
  END IF;

  -- Lock the products in a fixed order (avoids deadlocks between checkouts).
  PERFORM 1
  FROM products p
  WHERE p.id IN (SELECT product_id FROM cart_items WHERE cart_id = v_cart_id)
  ORDER BY p.id
  FOR UPDATE;

  IF EXISTS (
    SELECT 1
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    WHERE ci.cart_id = v_cart_id
      AND (NOT p.is_active OR p.stock < ci.quantity)
  ) THEN
    RAISE EXCEPTION 'One or more items are out of stock' USING ERRCODE = 'P0001';
  END IF;

  -- Prices come from products, never from the client or cart_items.unit_price.
  SELECT COALESCE(SUM(ci.quantity * p.price), 0)
  INTO v_subtotal
  FROM cart_items ci
  JOIN products p ON p.id = ci.product_id
  WHERE ci.cart_id = v_cart_id;

  v_tax      := ROUND(v_subtotal * 0.10, 2);
  v_shipping := CASE WHEN v_subtotal >= 50 THEN 0 ELSE 10 END;
  v_total    := v_subtotal + v_tax + v_shipping;

  INSERT INTO orders (
    user_id, status, total_amount, shipping_amount, tax_amount,
    discount_amount, currency, shipping_address, billing_address, notes
  )
  VALUES (
    v_user, 'pending', v_total, v_shipping, v_tax,
    0, 'USD', p_shipping_address, p_shipping_address, LEFT(p_notes, 1000)
  )
  RETURNING * INTO v_order;

  INSERT INTO order_items (order_id, product_id, quantity, unit_price)
  SELECT v_order.id, ci.product_id, ci.quantity, p.price
  FROM cart_items ci
  JOIN products p ON p.id = ci.product_id
  WHERE ci.cart_id = v_cart_id;

  UPDATE products p
  SET stock = p.stock - ci.quantity
  FROM cart_items ci
  WHERE ci.cart_id = v_cart_id
    AND p.id = ci.product_id;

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

  -- Payment starts pending; only an admin (or a future gateway webhook
  -- running as service role) can mark it paid.
  INSERT INTO payments (order_id, amount, currency, method, status, transaction_id, payment_data)
  VALUES (
    v_order.id, v_total, 'USD', p_payment_method, 'pending',
    'TXN-' || UPPER(REPLACE(gen_random_uuid()::text, '-', '')),
    v_pay_data
  );

  DELETE FROM cart_items WHERE cart_id = v_cart_id;

  PERFORM log_audit('order.placed', 'order', v_order.id::text,
                    jsonb_build_object('total', v_total, 'method', p_payment_method));

  RETURN v_order;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(JSONB, public.payment_method, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(JSONB, public.payment_method, JSONB, TEXT) TO authenticated;
