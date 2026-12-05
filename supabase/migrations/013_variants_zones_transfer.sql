-- =============================================================================
-- 013: Product variants (sizes / colours, free values) + delivery zones +
--      bank / e-wallet transfer with receipt          (Phases 13 + 14)
--
-- Variants
--   products.options   jsonb, the merchant's own option list, any names/values:
--     [{ "id":"o1", "name":{"en":"Size","ar":"المقاس"}, "kind":"size"|"color"|"text",
--        "values":[{ "id":"v1", "label":{"en":"M","ar":"M"}, "hex":"#000000"? }] }]
--   product_variants   one row per combination (option_values = value ids in option
--                      order), own stock, optional own price, sku, image index.
--   A product WITH variants: products.stock is kept = sum of active variant stock
--   (trigger), so lists and "out of stock" work unchanged. Without variants: as before.
--
-- Delivery
--   delivery_zones     name en/ar, fee, active, order. When at least one zone is active
--                      the checkout must pick one and the fee comes from it.
--
-- Payments
--   payment_method += 'bank_transfer'. Enabled methods live in
--   site_settings.content.payments { cod, transfer, transferDetails{en,ar} }.
--   The customer uploads a receipt (private bucket `receipts`, via the server);
--   the admin approves (payment -> paid) or rejects (-> failed) in the order sheet.
--
-- NOTE: if the SQL editor complains about "unsafe use of new value bank_transfer",
-- run the ALTER TYPE line alone first, then the rest of the file.
-- =============================================================================

ALTER TYPE public.payment_method ADD VALUE IF NOT EXISTS 'bank_transfer';

-- 1. Variants -------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS options JSONB NOT NULL DEFAULT '[]'::jsonb;

DO $$ BEGIN
  ALTER TABLE public.products ADD CONSTRAINT products_options_array
    CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) <= 3);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.product_variants (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  option_values TEXT[] NOT NULL CHECK (cardinality(option_values) BETWEEN 1 AND 3),
  price         NUMERIC(12,2) CHECK (price IS NULL OR price >= 0),
  stock         INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sku           TEXT CHECK (sku IS NULL OR char_length(sku) <= 60),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  image_index   SMALLINT CHECK (image_index IS NULL OR image_index BETWEEN 0 AND 3),
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, option_values)
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id);

DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_variants_read ON public.product_variants;
CREATE POLICY product_variants_read ON public.product_variants
  FOR SELECT USING (is_active OR public.is_admin());

DROP POLICY IF EXISTS product_variants_admin_write ON public.product_variants;
CREATE POLICY product_variants_admin_write ON public.product_variants
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

GRANT SELECT ON public.product_variants TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_variants TO authenticated;

-- products.stock = sum of active variant stock (only for products that have variants).
CREATE OR REPLACE FUNCTION public._sync_product_stock(p_product_id UUID)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE products p
  SET stock = COALESCE((SELECT SUM(v.stock) FROM product_variants v
                        WHERE v.product_id = p.id AND v.is_active), 0)
  WHERE p.id = p_product_id
    AND EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id);
$$;
REVOKE ALL ON FUNCTION public._sync_product_stock(UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_variants_sync_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public._sync_product_stock(OLD.product_id);
    RETURN OLD;
  END IF;
  PERFORM public._sync_product_stock(NEW.product_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_product_variants_stock ON public.product_variants;
CREATE TRIGGER trg_product_variants_stock
  AFTER INSERT OR UPDATE OF stock, is_active OR DELETE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.trg_variants_sync_stock();

-- An admin editing products.stock by hand cannot desync a product that has variants.
CREATE OR REPLACE FUNCTION public.trg_products_variant_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.stock IS DISTINCT FROM OLD.stock
     AND EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = NEW.id) THEN
    NEW.stock := COALESCE((SELECT SUM(v.stock) FROM product_variants v
                           WHERE v.product_id = NEW.id AND v.is_active), 0);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_variant_stock ON public.products;
CREATE TRIGGER trg_products_variant_stock
  BEFORE UPDATE OF stock ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.trg_products_variant_stock();

-- Label of a variant in one language, e.g. "M / Black".
CREATE OR REPLACE FUNCTION public.variant_label(p_options JSONB, p_values TEXT[], p_lang TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT string_agg(
           COALESCE(NULLIF(x.val->'label'->>p_lang, ''), x.val->'label'->>'en', v.vid),
           ' / ' ORDER BY v.ord)
  FROM unnest(p_values) WITH ORDINALITY AS v(vid, ord)
  LEFT JOIN LATERAL (
    SELECT val FROM jsonb_array_elements(COALESCE(p_options, '[]'::jsonb)) o,
                    jsonb_array_elements(COALESCE(o->'values', '[]'::jsonb)) val
    WHERE val->>'id' = v.vid
    LIMIT 1
  ) x ON TRUE;
$$;

-- Admin: save the option list and every variant of a product in one transaction.
--   p_variants: [{ "option_values":["v1","v2"], "price":null|n, "stock":n, "sku":"",
--                  "is_active":true, "image_index":null|0..3 }]
-- Variants are matched by option_values, so stock of unchanged combinations is kept.
-- Combinations not in the list are deleted (order history keeps its label snapshot).
CREATE OR REPLACE FUNCTION public.admin_save_product_variants(
  p_product_id UUID,
  p_options    JSONB,
  p_variants   JSONB
)
RETURNS SETOF public.product_variants
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  IF jsonb_typeof(p_options) <> 'array' OR jsonb_typeof(p_variants) <> 'array'
     OR jsonb_array_length(p_variants) > 200 THEN
    RAISE EXCEPTION 'Invalid options or variants' USING ERRCODE = '22023';
  END IF;

  PERFORM 1 FROM products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found' USING ERRCODE = 'P0002';
  END IF;

  UPDATE products SET options = p_options WHERE id = p_product_id;

  DELETE FROM product_variants v
  WHERE v.product_id = p_product_id
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(p_variants) e
      WHERE ARRAY(SELECT jsonb_array_elements_text(e->'option_values')) = v.option_values
    );

  INSERT INTO product_variants (product_id, option_values, price, stock, sku, is_active, image_index, sort_order)
  SELECT p_product_id,
         ARRAY(SELECT jsonb_array_elements_text(e->'option_values')),
         NULLIF(e->>'price', '')::numeric,
         GREATEST(COALESCE((e->>'stock')::int, 0), 0),
         NULLIF(TRIM(e->>'sku'), ''),
         COALESCE((e->>'is_active')::boolean, TRUE),
         NULLIF(e->>'image_index', '')::smallint,
         i::int
  FROM jsonb_array_elements(p_variants) WITH ORDINALITY AS t(e, i)
  ON CONFLICT (product_id, option_values) DO UPDATE
    SET price       = EXCLUDED.price,
        stock       = EXCLUDED.stock,
        sku         = EXCLUDED.sku,
        is_active   = EXCLUDED.is_active,
        image_index = EXCLUDED.image_index,
        sort_order  = EXCLUDED.sort_order;

  -- No variants left: the product goes back to its own stock (keep the last sum).
  PERFORM public._sync_product_stock(p_product_id);

  PERFORM log_audit('product.variants_saved', 'product', p_product_id::text,
                    jsonb_build_object('variants', jsonb_array_length(p_variants)));

  RETURN QUERY SELECT * FROM product_variants WHERE product_id = p_product_id ORDER BY sort_order;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_save_product_variants(UUID, JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_product_variants(UUID, JSONB, JSONB) TO authenticated;

-- Order lines remember which variant was bought (label snapshot survives deletes).
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS variant_id    UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS variant_label JSONB;

-- Restock returns variant stock for variant lines, product stock for the others.
CREATE OR REPLACE FUNCTION public._restock_order(p_order_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE product_variants v
  SET stock = v.stock + oi.quantity
  FROM order_items oi
  WHERE oi.order_id = p_order_id AND oi.variant_id = v.id;

  UPDATE products p
  SET stock = p.stock + oi.quantity
  FROM order_items oi
  WHERE oi.order_id = p_order_id AND p.id = oi.product_id AND oi.variant_id IS NULL
    AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id);
END;
$$;
REVOKE ALL ON FUNCTION public._restock_order(UUID) FROM PUBLIC, anon, authenticated;

-- 2. Delivery zones ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en    TEXT NOT NULL CHECK (char_length(name_en) BETWEEN 1 AND 80),
  name_ar    TEXT NOT NULL CHECK (char_length(name_ar) BETWEEN 1 AND 80),
  fee        NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (fee >= 0),
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_delivery_zones_updated_at ON public.delivery_zones;
CREATE TRIGGER trg_delivery_zones_updated_at
  BEFORE UPDATE ON public.delivery_zones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS delivery_zones_read ON public.delivery_zones;
CREATE POLICY delivery_zones_read ON public.delivery_zones
  FOR SELECT USING (is_active OR public.is_admin());

DROP POLICY IF EXISTS delivery_zones_admin_write ON public.delivery_zones;
CREATE POLICY delivery_zones_admin_write ON public.delivery_zones
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

GRANT SELECT ON public.delivery_zones TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.delivery_zones TO authenticated;

-- West Bank split (the merchant edits the fees). Gaza starts inactive.
INSERT INTO public.delivery_zones (name_en, name_ar, fee, is_active, sort_order)
SELECT * FROM (VALUES
  ('West Bank',   'الضفة الغربية', 20::numeric, TRUE,  10),
  ('Jerusalem',   'القدس',          30::numeric, TRUE,  20),
  ('Inside (48)', 'الداخل',         70::numeric, TRUE,  30),
  ('Gaza',        'غزة',            20::numeric, FALSE, 40)
) AS z(name_en, name_ar, fee, is_active, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.delivery_zones);

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_zone_id   UUID REFERENCES public.delivery_zones(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS delivery_zone_name JSONB;

-- 3. Receipts bucket (private: only the server writes, only admins read) ----------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('receipts', 'receipts', FALSE, 5242880,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS receipts_admin_select ON storage.objects;
CREATE POLICY receipts_admin_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'receipts' AND public.is_admin());

-- 4. place_guest_order: variants + zones + allowed payment methods ----------------
-- New argument p_zone_id, so the old 6-argument version is dropped first.
DROP FUNCTION IF EXISTS public.place_guest_order(JSONB, JSONB, JSONB, public.payment_method, JSONB, TEXT);

--   p_items: [{ "product_id": uuid, "variant_id": uuid|null, "quantity": int }]
CREATE OR REPLACE FUNCTION public.place_guest_order(
  p_items            JSONB,
  p_customer         JSONB,
  p_shipping_address JSONB,
  p_payment_method   public.payment_method,
  p_payment_data     JSONB DEFAULT '{}'::jsonb,
  p_notes            TEXT  DEFAULT NULL,
  p_zone_id          UUID  DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order    public.orders;
  v_cfg      public.site_settings;
  v_zone     public.delivery_zones;
  v_payments JSONB;
  v_subtotal NUMERIC(12,2);
  v_tax      NUMERIC(12,2);
  v_shipping NUMERIC(12,2);
  v_total    NUMERIC(12,2);
  v_currency TEXT;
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

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Cart is empty' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_cfg FROM site_settings WHERE id;
  v_payments := COALESCE(v_cfg.content->'payments', '{}'::jsonb);

  -- Payment method must be switched on in the dashboard.
  IF p_payment_method IS NULL
     OR (p_payment_method::text = 'cash_on_delivery'
         AND COALESCE((v_payments->>'cod')::boolean, TRUE) = FALSE)
     OR (p_payment_method::text = 'bank_transfer'
         AND COALESCE((v_payments->>'transfer')::boolean, FALSE) = FALSE)
     OR (p_payment_method::text IN ('credit_card', 'paypal')
         AND NOT COALESCE((SELECT mock_payments_enabled FROM app_settings WHERE id), FALSE)) THEN
    RAISE EXCEPTION 'Payment method not available' USING ERRCODE = '22023';
  END IF;

  -- Delivery zone: required as soon as one zone is active.
  IF EXISTS (SELECT 1 FROM delivery_zones WHERE is_active) THEN
    SELECT * INTO v_zone FROM delivery_zones WHERE id = p_zone_id AND is_active;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Delivery zone is required' USING ERRCODE = '22023';
    END IF;
  END IF;

  -- Normalise the lines (merge duplicates).
  CREATE TEMP TABLE _lines ON COMMIT DROP AS
  SELECT (e->>'product_id')::uuid AS product_id,
         NULLIF(e->>'variant_id', '')::uuid AS variant_id,
         SUM((e->>'quantity')::int) AS quantity
  FROM jsonb_array_elements(p_items) e
  GROUP BY 1, 2;

  IF EXISTS (SELECT 1 FROM _lines WHERE quantity IS NULL OR quantity < 1 OR quantity > 99) THEN
    RAISE EXCEPTION 'Invalid quantity' USING ERRCODE = '22023';
  END IF;

  -- Lock products then variants in a fixed order (no deadlocks between checkouts).
  PERFORM 1 FROM products p WHERE p.id IN (SELECT product_id FROM _lines) ORDER BY p.id FOR UPDATE;
  PERFORM 1 FROM product_variants v
  WHERE v.id IN (SELECT variant_id FROM _lines WHERE variant_id IS NOT NULL)
  ORDER BY v.id FOR UPDATE;

  -- A product with variants needs a valid, active variant of THAT product; a product
  -- without variants must not get one. Stock is checked on the variant when there is one.
  IF EXISTS (
    SELECT 1 FROM _lines l
    LEFT JOIN products p ON p.id = l.product_id
    LEFT JOIN product_variants v ON v.id = l.variant_id
    WHERE p.id IS NULL OR NOT p.is_active
       OR (l.variant_id IS NULL AND EXISTS (SELECT 1 FROM product_variants x WHERE x.product_id = p.id AND x.is_active))
       OR (l.variant_id IS NOT NULL AND (v.id IS NULL OR v.product_id <> p.id OR NOT v.is_active))
       OR (l.variant_id IS NULL AND p.stock < l.quantity)
       OR (l.variant_id IS NOT NULL AND v.stock < l.quantity)
  ) THEN
    RAISE EXCEPTION 'One or more items are out of stock' USING ERRCODE = 'P0001';
  END IF;

  -- Prices come from the database (variant price overrides the product price).
  SELECT COALESCE(SUM(l.quantity * COALESCE(v.price, p.price)), 0) INTO v_subtotal
  FROM _lines l
  JOIN products p ON p.id = l.product_id
  LEFT JOIN product_variants v ON v.id = l.variant_id;

  v_currency := COALESCE(v_cfg.currency, 'ILS');
  v_tax      := ROUND(v_subtotal * COALESCE(v_cfg.tax_rate, 0), 2);
  v_shipping := CASE
                  WHEN v_cfg.free_shipping_threshold IS NOT NULL
                       AND v_subtotal >= v_cfg.free_shipping_threshold THEN 0
                  WHEN v_zone.id IS NOT NULL THEN v_zone.fee
                  ELSE COALESCE(v_cfg.shipping_fee, 0)
                END;
  v_total    := v_subtotal + v_tax + v_shipping;

  INSERT INTO orders (
    user_id, customer_name, customer_email, customer_phone,
    status, total_amount, shipping_amount, tax_amount, discount_amount, currency,
    shipping_address, billing_address, notes, delivery_zone_id, delivery_zone_name
  )
  VALUES (
    NULL, v_name, v_email, v_phone,
    'pending', v_total, v_shipping, v_tax, 0, v_currency,
    p_shipping_address, p_shipping_address, LEFT(p_notes, 1000),
    v_zone.id,
    CASE WHEN v_zone.id IS NULL THEN NULL
         ELSE jsonb_build_object('en', v_zone.name_en, 'ar', v_zone.name_ar) END
  )
  RETURNING * INTO v_order;

  INSERT INTO order_items (order_id, product_id, variant_id, variant_label, quantity, unit_price)
  SELECT v_order.id, l.product_id, l.variant_id,
         CASE WHEN v.id IS NULL THEN NULL ELSE jsonb_build_object(
           'en', public.variant_label(p.options, v.option_values, 'en'),
           'ar', public.variant_label(p.options, v.option_values, 'ar')) END,
         l.quantity, COALESCE(v.price, p.price)
  FROM _lines l
  JOIN products p ON p.id = l.product_id
  LEFT JOIN product_variants v ON v.id = l.variant_id;

  -- Variant lines: the trigger recomputes products.stock from the variants.
  UPDATE product_variants v SET stock = v.stock - l.quantity
  FROM _lines l WHERE l.variant_id = v.id;

  UPDATE products p SET stock = p.stock - l.quantity
  FROM _lines l WHERE l.variant_id IS NULL AND p.id = l.product_id;

  -- Safe, display-only payment fields (never a full card number).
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
    v_order.id, v_total, v_currency, p_payment_method, 'pending',
    'TXN-' || UPPER(REPLACE(gen_random_uuid()::text, '-', '')),
    v_pay_data
  );

  PERFORM log_audit('order.placed', 'order', v_order.id::text,
                    jsonb_build_object('total', v_total, 'method', p_payment_method, 'guest', true,
                                       'zone', v_zone.name_en));

  RETURN v_order;
END;
$$;

REVOKE ALL ON FUNCTION public.place_guest_order(JSONB, JSONB, JSONB, public.payment_method, JSONB, TEXT, UUID)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_guest_order(JSONB, JSONB, JSONB, public.payment_method, JSONB, TEXT, UUID)
  TO service_role;

-- 5. Attach a transfer receipt (called by the server with the service role) -------
CREATE OR REPLACE FUNCTION public.guest_attach_receipt(
  p_order_id  UUID,
  p_email     TEXT,
  p_path      TEXT,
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
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  IF NOT FOUND OR v_order.customer_email IS DISTINCT FROM LOWER(TRIM(p_email)) THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0002';
  END IF;
  IF p_path IS NULL OR p_path !~ ('^' || p_order_id::text || '/[A-Za-z0-9_.-]+$') THEN
    RAISE EXCEPTION 'Invalid receipt path' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_payment FROM payments
  WHERE order_id = p_order_id AND method::text = 'bank_transfer' AND status IN ('pending', 'failed')
  ORDER BY created_at DESC LIMIT 1
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No transfer awaiting a receipt' USING ERRCODE = 'P0002';
  END IF;

  UPDATE payments
  SET status       = 'pending',
      payment_data = COALESCE(payment_data, '{}'::jsonb) || jsonb_strip_nulls(jsonb_build_object(
                       'receipt_path', p_path,
                       'reference',    NULLIF(LEFT(TRIM(COALESCE(p_reference, '')), 60), ''),
                       'receipt_at',   NOW()))
  WHERE id = v_payment.id
  RETURNING * INTO v_payment;

  PERFORM log_audit('payment.receipt_uploaded', 'order', p_order_id::text,
                    jsonb_build_object('payment_id', v_payment.id));
  RETURN v_payment;
END;
$$;
REVOKE ALL ON FUNCTION public.guest_attach_receipt(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guest_attach_receipt(UUID, TEXT, TEXT, TEXT) TO service_role;
