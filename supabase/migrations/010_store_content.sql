-- =============================================================================
-- 010: The dashboard controls the store (Phase 11)
--
-- * site_settings     one row: pricing (typed columns, read by place_guest_order)
--                     + `content` jsonb (name, logo, contact, socials,
--                     announcement bar, SEO). Shape: src/storefront/lib/store-settings.ts
-- * store_pages       footer pages (privacy, terms, ...) as bilingual markdown.
--                     No row = the store shows its built-in text.
-- * landing_sections  home page sections: on/off, order, text/image overrides
--                     ({ "en": { "<i18n key>": "text" }, "ar": {...} }).
--
-- Everyone can read (the store is public), only admin/staff can write
-- (RLS public.is_admin()). place_guest_order now takes tax, shipping and
-- currency from site_settings instead of hard-coded numbers.
-- =============================================================================

-- 1. site_settings ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  id                      BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  currency                TEXT          NOT NULL DEFAULT 'USD' CHECK (currency ~ '^[A-Z]{3}$'),
  tax_rate                NUMERIC(5,4)  NOT NULL DEFAULT 0.10 CHECK (tax_rate >= 0 AND tax_rate <= 0.5),
  shipping_fee            NUMERIC(12,2) NOT NULL DEFAULT 10   CHECK (shipping_fee >= 0),
  free_shipping_threshold NUMERIC(12,2)          DEFAULT 50   CHECK (free_shipping_threshold IS NULL OR free_shipping_threshold >= 0),
  content                 JSONB         NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(content) = 'object'),
  updated_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

INSERT INTO public.site_settings (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS site_settings_read ON public.site_settings;
CREATE POLICY site_settings_read ON public.site_settings FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS site_settings_admin_update ON public.site_settings;
CREATE POLICY site_settings_admin_update ON public.site_settings
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT UPDATE (currency, tax_rate, shipping_fee, free_shipping_threshold, content)
  ON public.site_settings TO authenticated;

-- 2. store_pages -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_pages (
  slug       TEXT PRIMARY KEY CHECK (slug IN ('contact', 'faq', 'shipping', 'privacy', 'terms', 'refunds')),
  title_en   TEXT NOT NULL DEFAULT '' CHECK (char_length(title_en) <= 200),
  title_ar   TEXT NOT NULL DEFAULT '' CHECK (char_length(title_ar) <= 200),
  body_en    TEXT NOT NULL DEFAULT '' CHECK (char_length(body_en) <= 50000),
  body_ar    TEXT NOT NULL DEFAULT '' CHECK (char_length(body_ar) <= 50000),
  published  BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_store_pages_updated_at ON public.store_pages;
CREATE TRIGGER trg_store_pages_updated_at
  BEFORE UPDATE ON public.store_pages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.store_pages ENABLE ROW LEVEL SECURITY;

-- The store only sees published pages; admins see drafts too.
DROP POLICY IF EXISTS store_pages_read ON public.store_pages;
CREATE POLICY store_pages_read ON public.store_pages
  FOR SELECT USING (published OR public.is_admin());

DROP POLICY IF EXISTS store_pages_admin_write ON public.store_pages;
CREATE POLICY store_pages_admin_write ON public.store_pages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

GRANT SELECT ON public.store_pages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.store_pages TO authenticated;

-- 3. landing_sections ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.landing_sections (
  key        TEXT PRIMARY KEY CHECK (key IN (
               'hero', 'marquee', 'features', 'featured', 'flash_sale',
               'about', 'testimonials', 'newsletter')),
  enabled    BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  content    JSONB   NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(content) = 'object'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.landing_sections (key, sort_order) VALUES
  ('hero', 10), ('marquee', 20), ('features', 30), ('featured', 40),
  ('flash_sale', 50), ('about', 60), ('testimonials', 70), ('newsletter', 80)
ON CONFLICT (key) DO NOTHING;

DROP TRIGGER IF EXISTS trg_landing_sections_updated_at ON public.landing_sections;
CREATE TRIGGER trg_landing_sections_updated_at
  BEFORE UPDATE ON public.landing_sections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.landing_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS landing_sections_read ON public.landing_sections;
CREATE POLICY landing_sections_read ON public.landing_sections FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS landing_sections_admin_update ON public.landing_sections;
CREATE POLICY landing_sections_admin_update ON public.landing_sections
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

GRANT SELECT ON public.landing_sections TO anon, authenticated;
GRANT UPDATE (enabled, sort_order, content) ON public.landing_sections TO authenticated;

-- 4. Storage bucket for store images (logo, hero, about, OG image) ----------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('site', 'site', TRUE, 4194304,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS site_images_admin_insert ON storage.objects;
CREATE POLICY site_images_admin_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'site' AND public.is_admin());

DROP POLICY IF EXISTS site_images_admin_update ON storage.objects;
CREATE POLICY site_images_admin_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'site' AND public.is_admin())
  WITH CHECK (bucket_id = 'site' AND public.is_admin());

DROP POLICY IF EXISTS site_images_admin_delete ON storage.objects;
CREATE POLICY site_images_admin_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'site' AND public.is_admin());

DROP POLICY IF EXISTS site_images_admin_select ON storage.objects;
CREATE POLICY site_images_admin_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'site' AND public.is_admin());

-- 5. place_guest_order: pricing from site_settings ---------------------------------
-- Same signature and checks as 007; only tax / shipping / currency changed.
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
  v_cfg      public.site_settings;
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

  IF p_payment_method IS NULL THEN
    RAISE EXCEPTION 'Payment method is required' USING ERRCODE = '22023';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Cart is empty' USING ERRCODE = '22023';
  END IF;

  CREATE TEMP TABLE _lines ON COMMIT DROP AS
  SELECT (e->>'product_id')::uuid AS product_id, SUM((e->>'quantity')::int) AS quantity
  FROM jsonb_array_elements(p_items) e
  GROUP BY 1;

  IF EXISTS (SELECT 1 FROM _lines WHERE quantity IS NULL OR quantity < 1 OR quantity > 99) THEN
    RAISE EXCEPTION 'Invalid quantity' USING ERRCODE = '22023';
  END IF;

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

  SELECT COALESCE(SUM(l.quantity * p.price), 0) INTO v_subtotal
  FROM _lines l JOIN products p ON p.id = l.product_id;

  -- Pricing rules from the dashboard (Store settings). Defaults = the old constants.
  SELECT * INTO v_cfg FROM site_settings WHERE id;
  v_currency := COALESCE(v_cfg.currency, 'USD');
  v_tax      := ROUND(v_subtotal * COALESCE(v_cfg.tax_rate, 0.10), 2);
  v_shipping := CASE
                  WHEN NOT FOUND THEN CASE WHEN v_subtotal >= 50 THEN 0 ELSE 10 END
                  WHEN v_cfg.free_shipping_threshold IS NOT NULL
                       AND v_subtotal >= v_cfg.free_shipping_threshold THEN 0
                  ELSE v_cfg.shipping_fee
                END;
  v_total    := v_subtotal + v_tax + v_shipping;

  INSERT INTO orders (
    user_id, customer_name, customer_email, customer_phone,
    status, total_amount, shipping_amount, tax_amount, discount_amount, currency,
    shipping_address, billing_address, notes
  )
  VALUES (
    NULL, v_name, v_email, v_phone,
    'pending', v_total, v_shipping, v_tax, 0, v_currency,
    p_shipping_address, p_shipping_address, LEFT(p_notes, 1000)
  )
  RETURNING * INTO v_order;

  INSERT INTO order_items (order_id, product_id, quantity, unit_price)
  SELECT v_order.id, l.product_id, l.quantity, p.price
  FROM _lines l JOIN products p ON p.id = l.product_id;

  UPDATE products p SET stock = p.stock - l.quantity
  FROM _lines l WHERE p.id = l.product_id;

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
                    jsonb_build_object('total', v_total, 'method', p_payment_method, 'guest', true));

  RETURN v_order;
END;
$$;

-- CREATE OR REPLACE keeps grants, but restate them so this file stands alone.
REVOKE ALL ON FUNCTION public.place_guest_order(JSONB, JSONB, JSONB, public.payment_method, JSONB, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_guest_order(JSONB, JSONB, JSONB, public.payment_method, JSONB, TEXT)
  TO service_role;
